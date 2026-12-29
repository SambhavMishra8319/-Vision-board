import { defineConfig, devices } from "@playwright/test";
import { getTestEnv } from "./tests/helpers/test-env";

const env = getTestEnv();
const baseURL = "http://localhost:3217";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure", timezoneId: "Asia/Kolkata", locale: "en-US" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } }, testIgnore: /mobile/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile/ },
  ],
  webServer: {
    command: "npm run build && npm run start -- -p 3217",
    url: baseURL,
    timeout: 240_000,
    reuseExistingServer: false,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: env.url,
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: env.publishableKey,
      NEXT_PUBLIC_SITE_URL: baseURL,
      AI_PROVIDER: "",
    },
  },
});
