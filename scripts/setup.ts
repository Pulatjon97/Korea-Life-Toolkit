/** First-time setup: creates .env, the local database, its tables, and the demo account. */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

if (existsSync(".env")) {
  console.info("Keeping your existing .env");
} else {
  const secret = randomBytes(32).toString("base64");
  const example = readFileSync(".env.example", "utf8");
  writeFileSync(
    ".env",
    example.replace('BETTER_AUTH_SECRET=""', () => `BETTER_AUTH_SECRET="${secret}"`),
  );
  console.info("Created .env with a new secret");
}

for (const command of [
  ["prisma", "migrate", "deploy"],
  ["tsx", "prisma/seed.ts"],
]) {
  const { status } = spawnSync("tsx", ["scripts/with-db.ts", ...command], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (status !== 0) process.exit(status ?? 1);
}

console.info("\nReady. Start the app with: npm run dev\nThen open http://localhost:3000");
