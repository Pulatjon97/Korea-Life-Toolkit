/**
 * Runs a command with a database available:
 *
 *   tsx scripts/with-db.ts next dev
 *   tsx scripts/with-db.ts --test vitest run     (uses a separate "<name>_test" database)
 *   tsx scripts/with-db.ts                       (keeps the database running until Ctrl+C)
 *
 * With the default DATABASE_URL it starts a real PostgreSQL from node_modules and keeps the data in
 * .data/, so there's nothing to install. With any other DATABASE_URL it uses that database.
 */
import "dotenv/config";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { connect } from "node:net";
import path from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import { Client } from "pg";

const LOCAL_PORT = 5433;
const LOCAL_HOSTS = ["localhost", "127.0.0.1"];

const args = process.argv.slice(2);
const testing = args[0] === "--test";
if (testing) args.shift();

if (!process.env.DATABASE_URL) fail("DATABASE_URL is not set. Run `npm run setup` first.");
const url = new URL(process.env.DATABASE_URL!);
if (testing) url.pathname += "_test";
process.env.DATABASE_URL = url.toString();

main().catch((error) => fail(error instanceof Error ? error.message : String(error)));

async function main() {
  const local = await startLocalDatabase();
  // Ctrl+C reaches the command as well. Wait for it to finish before stopping the database.
  process.on("SIGINT", () => {});

  let code = 0;
  try {
    if (local || testing) await createDatabaseIfMissing();
    if (testing) {
      Object.assign(process.env, {
        BETTER_AUTH_SECRET: "only-used-by-the-automated-tests-0123456789",
        BETTER_AUTH_URL: "http://localhost:3100",
        AUTH_RATE_LIMIT: "off",
        DEMO_MODE: "false",
      });
      code = await run("prisma", ["migrate", "deploy"]);
    }
    if (code === 0)
      code = args.length > 0 ? await run(args[0], args.slice(1)) : await waitForStop();
  } finally {
    await local?.stop();
  }
  // Not process.exit(), so the embedded database can finish its own clean-up.
  process.exitCode = code;
}

async function startLocalDatabase(): Promise<EmbeddedPostgres | null> {
  if (!LOCAL_HOSTS.includes(url.hostname) || Number(url.port) !== LOCAL_PORT) return null;
  if (await isListening()) return null; // Already running in another terminal.

  const databaseDir = path.resolve(".data/postgres");
  const postgres = new EmbeddedPostgres({
    databaseDir,
    port: LOCAL_PORT,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    persistent: true,
    autoRehydrateSymlinks: true,
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
    onError: (message) => {
      if (message instanceof Error || /FATAL|PANIC/.test(String(message))) console.error(message);
    },
  });
  if (!existsSync(path.join(databaseDir, "PG_VERSION"))) {
    console.info("Creating a local PostgreSQL database in .data/ (first run only)");
    await postgres.initialise();
  }
  await postgres.start();
  console.info(`Local PostgreSQL is running on port ${LOCAL_PORT}`);
  return postgres;
}

function isListening(): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect(LOCAL_PORT, "127.0.0.1");
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("error", () => resolve(false));
  });
}

async function createDatabaseIfMissing() {
  const name = decodeURIComponent(url.pathname.slice(1));
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (!rowCount) await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
  } finally {
    await client.end();
  }
}

function run(command: string, commandArgs: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, {
      stdio: "inherit",
      shell: process.platform === "win32",
    });
    child.once("error", reject);
    child.once("exit", (code, signal) => resolve(signal === "SIGINT" ? 0 : (code ?? 1)));
  });
}

function waitForStop(): Promise<number> {
  console.info("Press Ctrl+C to stop.");
  const keepAlive = setInterval(() => {}, 60_000);
  return new Promise((resolve) =>
    process.once("SIGINT", () => {
      clearInterval(keepAlive);
      resolve(0);
    }),
  );
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}
