import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    server: {
      deps: {
        // @xml-tools/parser and @xml-tools/ast are CJS-only packages used
        // transitively via @ooxml-tools/ooxml-core. Inline them so they
        // resolve correctly in the ESM test environment.
        inline: ["@xml-tools/parser", "@xml-tools/ast", "chevrotain"],
      },
    },
  },
});
