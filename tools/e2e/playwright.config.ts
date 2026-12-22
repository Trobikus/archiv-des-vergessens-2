import { defineConfig, devices } from "@playwright/test";

const port = 4317;
const baseURL = `http://localhost:${String(port)}`;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    // Own build with the account gate off: the production build is locked
    // without the Grimoire Launcher and would show only the lock screen.
    command: `npm run build -w @adv/client -- --outDir dist-e2e --emptyOutDir && npm run preview -w @adv/client -- --outDir dist-e2e --port ${String(port)} --strictPort`,
    env: { VITE_ACCOUNT_GATE: "off" },
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
