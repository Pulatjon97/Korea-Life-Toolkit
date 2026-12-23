import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // `prisma generate` runs on install, before a .env file exists, so this may be empty then.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
