import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/shared/tests/setup/vitest.setup.ts"],
    include: ["src/**/tests/**/*.test.{ts,tsx}"],
    css: false,
    testTimeout: 30_000,
    env: {
      NEXT_PUBLIC_USAR_MOCKS: "true",
      NEXT_PUBLIC_RETRASO_MOCK_MS: "0",
    },
    coverage: {
      provider: "v8",
      include: [
        "src/**/dominio/**",
        "src/**/aplicacion/**",
        "src/shared/utils/**",
        "src/api/**",
        "src/mock-server/**",
      ],
      exclude: ["src/**/tests/**", "src/**/*.md"],
      thresholds: {
        lines: 90,
        functions: 90,
        branches: 90,
        statements: 90,
      },
    },
  },
});
