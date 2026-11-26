import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    clearMocks: true,
    restoreMocks: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: [
        "src/lib/repository/*.ts",
        "src/lib/utils.ts",
        "src/lib/consumption-filters-utils.ts",
        "src/lib/dashboard-utils.ts",
        "src/lib/items-filters-utils.ts",
        "src/lib/analytics-utils.ts",
        "src/lib/analytics-insights-utils.ts",
        "src/lib/analytics-filters-utils.ts",
        "src/lib/chips-utils.ts",
      ],
    },
  },
});
