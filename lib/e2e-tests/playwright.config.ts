import { defineConfig } from "@playwright/test";
import { execSync } from "node:child_process";

function chromiumPath(): string {
  if (process.env.CHROMIUM_PATH) return process.env.CHROMIUM_PATH;
  return execSync("which chromium").toString().trim();
}

export default defineConfig({
  testDir: "./tests",
  timeout: 45_000,
  expect: { timeout: 15_000 },
  retries: 1,
  workers: 2,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_BASE_URL || "http://localhost:80",
    launchOptions: { executablePath: chromiumPath() },
    viewport: { width: 1440, height: 900 },
  },
});
