import { defineConfig, devices } from "@playwright/test";

const baseURL = "http://localhost:3100";

/** Runs against the production build, with the test database from scripts/with-db.ts. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "android", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "npm run build && npx next start -p 3100",
    url: baseURL,
    timeout: 180_000,
    reuseExistingServer: false,
  },
});
