/**
 * @vscode/test-electron runner entry point.
 *
 * Run via: node dist/test/e2e/runTests.js
 *
 * Prerequisites:
 *   1. pnpm --filter @ooxml-tools/lsp-server build   (produces dist/bin.js)
 *   2. pnpm --filter @ooxml-tools/vscode-extension build  (produces dist/extension.js)
 *   3. pnpm --filter @ooxml-tools/vscode-extension build:e2e (produces dist/test/e2e/)
 */
import { runTests } from "@vscode/test-electron";
import path from "node:path";

async function main(): Promise<void> {
  // The extension root (where package.json lives).
  const extensionDevelopmentPath = path.resolve(__dirname, "../../..");

  // The compiled test suite entry.
  const extensionTestsPath = path.resolve(__dirname, "suite/index");

  await runTests({
    extensionDevelopmentPath,
    extensionTestsPath,
    // Disable other extensions so only ours activates.
    launchArgs: ["--disable-extensions"],
  });
}

main().catch((err: unknown) => {
  console.error("e2e test run failed:", err);
  process.exit(1);
});
