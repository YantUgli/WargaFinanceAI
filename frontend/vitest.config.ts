import { configDefaults, defineConfig } from "vitest/config";
import path from "node:path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
  test: {
    environment: "node",
    // Playwright specs in e2e/ run with `npm run test:e2e`, not Vitest
    exclude: [...configDefaults.exclude, "e2e/**"],
  },
});
