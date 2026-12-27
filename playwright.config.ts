import { release } from "node:os";
import { defineConfig, devices } from "@playwright/test";

// Playwright's WebKit build for macOS 14 and older is frozen and fails to start
// pages. Locally on those machines the mobile project falls back to Chromium
// with the same iPhone emulation; CI (Linux) always runs real WebKit.
const isLegacyMac =
  process.platform === "darwin" && Number(release().split(".")[0]) < 24;

const baseURL = "http://localhost:4173/natfiske/";

export default defineConfig({
  testDir: "e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: {
        ...devices["iPhone 15"],
        ...(isLegacyMac && !process.env.CI ? { browserName: "chromium" } : {}),
      },
    },
  ],
  webServer: {
    command: "npm run build && npm run preview -- --port 4173 --strictPort",
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
});
