import { defineConfig } from "vitest/config";
import path from "node:path";

const root = path.resolve(__dirname, "../..");

export default defineConfig({
  resolve: {
    alias: {
      // Mock vscode API so unit tests run outside a real VS Code host.
      vscode: path.resolve(__dirname, "test/__mocks__/vscode.ts"),
      // Point workspace packages to source so we don't need pre-built dist.
      "@ooxml-tools/sdk": path.resolve(root, "packages/sdk/src/index.ts"),
      "@ooxml-tools/lsp-server": path.resolve(
        root,
        "packages/lsp-server/src/index.ts",
      ),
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
    },
  },
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    exclude: ["test/e2e/**"],
    server: {
      deps: {
        // vscode-languageclient is CJS-only — inline it so Vite transforms it.
        inline: [
          "vscode-languageclient",
          "vscode-languageserver-protocol",
          "vscode-languageserver-types",
          "vscode-jsonrpc",
          "@ooxml-tools/sdk",
          "@ooxml-tools/lsp-server",
          "@ooxml-tools/ooxml-core",
          "@ooxml-tools/xlsx-engine",
          "@ooxml-tools/docx-engine",
          "@ooxml-tools/pptx-engine",
        ],
      },
    },
  },
});
