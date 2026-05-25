import { defineConfig } from "vitest/config";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

export default defineConfig({
  resolve: {
    alias: {
      // Point workspace packages to source so we don't need pre-built dist.
      "@ooxml-tools/sdk": path.resolve(root, "packages/sdk/src/index.ts"),
      "@ooxml-tools/ooxml-core": path.resolve(
        root,
        "packages/ooxml-core/src/index.ts",
      ),
      "@ooxml-tools/xlsx-engine": path.resolve(
        root,
        "packages/xlsx-engine/src/index.ts",
      ),
      "@ooxml-tools/docx-engine": path.resolve(
        root,
        "packages/docx-engine/src/index.ts",
      ),
      "@ooxml-tools/pptx-engine": path.resolve(
        root,
        "packages/pptx-engine/src/index.ts",
      ),
      "@ooxml-tools/test-fixtures": path.resolve(
        root,
        "packages/test-fixtures/src/index.ts",
      ),
      "@ooxml-tools/ms-validator": path.resolve(
        root,
        "packages/ms-validator/src/index.ts",
      ),
    },
  },
  test: {
    environment: "node",
    server: {
      deps: {
        // vscode-languageserver and its dependencies are CJS-only packages.
        // Instruct Vite to inline/transform them for the ESM test environment.
        // Also inline workspace source packages so Vite transforms their TS.
        inline: [
          "vscode-languageserver",
          "vscode-languageserver-textdocument",
          "vscode-languageserver-protocol",
          "vscode-languageserver-types",
          "vscode-jsonrpc",
          "@xml-tools/parser",
          "@xml-tools/ast",
          "chevrotain",
          "@ooxml-tools/sdk",
          "@ooxml-tools/ooxml-core",
          "@ooxml-tools/xlsx-engine",
          "@ooxml-tools/docx-engine",
          "@ooxml-tools/pptx-engine",
          "@ooxml-tools/test-fixtures",
          "@ooxml-tools/ms-validator",
        ],
      },
    },
  },
});
