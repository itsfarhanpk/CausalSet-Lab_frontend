import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

process.env.NEXT_PUBLIC_API_URL = "http://127.0.0.1:8000";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL(".", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.{ts,tsx}"],
  },
});
