import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    server: {
      deps: {
        // Inline CJS-only transitive deps from @ooxml-tools/ooxml-core
        inline: ["@xml-tools/parser", "@xml-tools/ast", "chevrotain"],
      },
    },
  },
});
