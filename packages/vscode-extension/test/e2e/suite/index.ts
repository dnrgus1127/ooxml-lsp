/**
 * Mocha test suite entry point.
 *
 * This file is loaded by @vscode/test-electron inside the VS Code extension
 * host. It creates a Mocha runner and points it at the compiled test files.
 */
import Mocha from "mocha";
import path from "node:path";
import fs from "node:fs";

export function run(): Promise<void> {
  const mocha = new Mocha({
    ui: "bdd",
    color: true,
    timeout: 60_000, // 60s — LSP startup is slow
  });

  const testsRoot = path.resolve(__dirname);

  // Enumerate .test.js files in the same directory.
  const files = fs
    .readdirSync(testsRoot)
    .filter((f) => f.endsWith(".test.js"));

  for (const f of files) {
    mocha.addFile(path.join(testsRoot, f));
  }

  return new Promise<void>((resolve, reject) => {
    mocha.run((failures) => {
      if (failures > 0) {
        reject(new Error(`${failures} test(s) failed.`));
      } else {
        resolve();
      }
    });
  });
}
