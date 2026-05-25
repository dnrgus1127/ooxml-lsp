import { defineConfig } from "vitest/config";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

export default defineConfig({
  resolve: {
    alias: {
      "@ooxml-tools/ooxml-core": path.resolve(
        root,
        "packages/ooxml-core/src/index.ts",
      ),
      "@ooxml-tools/test-fixtures": path.resolve(
        root,
        "packages/test-fixtures/src/index.ts",
      ),
    },
  },
  test: {
    environment: "node",
    server: {
      deps: {
        inline: [
          "@xml-tools/parser",
          "@xml-tools/ast",
          "chevrotain",
          "@ooxml-tools/ooxml-core",
          "@ooxml-tools/test-fixtures",
        ],
      },
    },
  },
});
