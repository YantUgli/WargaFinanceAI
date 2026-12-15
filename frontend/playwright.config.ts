import { defineConfig, devices } from "@playwright/test";

const PORT = 3000;
const isCI = !!process.env.CI;

// In CI, test the production build. Locally, `next dev` is enough and an
// already running dev server on the same port is reused.
// `next start` is used instead of server.ts because server.ts needs a newer Node than CI's.
const command = isCI ? `npm run build && npx next start -p ${PORT}` : "npm run dev";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // Budget Android phone: the primary target in PRODUCT.md
    ...devices["Pixel 5"],
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: {
    command,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 300_000,
    env: {
      // Empty key keeps POST /api/chat on the deterministic fallback parser
      GEMINI_API_KEY: "",
      NODE_ENV: isCI ? "production" : "development",
    },
  },
});
