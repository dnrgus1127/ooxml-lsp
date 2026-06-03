import { build } from 'esbuild'

// src/bin.ts 를 단일 ESM 번들로 묶는다.
// vscode-languageserver 계열만 외부로 두고 나머지(@ooxml/*, adm-zip 등)는 번들에 포함한다.
await build({
  entryPoints: ['src/bin.ts'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  outfile: 'dist/bin.js',
  external: [
    'vscode-languageserver',
    'vscode-languageserver/*',
    'vscode-languageserver-textdocument',
  ],
  // ESM 번들에는 require 가 없어, 번들에 포함된 CJS 의존성(adm-zip 등)이 호출하는
  // require("fs") 같은 동적 require 가 esbuild shim 에서 throw 된다.
  // createRequire 로 전역 require 를 주입해 그 shim 이 실제 require 를 쓰도록 한다.
  banner: {
    js: "import { createRequire as __ooxmlCreateRequire } from 'node:module'; globalThis.require = __ooxmlCreateRequire(import.meta.url);",
  },
})
