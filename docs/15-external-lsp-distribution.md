# 15. 외부 앱용 LSP 배포 전략

## 목적

외부 Electron 앱이 `@ooxml-tools/sdk`를 직접 조합하지 않고 `@ooxml-tools/lsp-server`를 child process로 실행해서 LSP 기능을 사용하도록 제공한다. MS Open XML SDK 기반 심층 검증이 핵심 기능이므로, 기본 배포 단위는 LSP 서버와 ms-validator 사이드카 바이너리가 함께 동작하는 형태로 둔다.

## 연결 흐름

![외부 앱 LSP 연결 흐름도](./assets/lsp-external-connection-flow.svg)

외부 앱은 `@ooxml-tools/lsp-server`를 stdio 기반 child process로 실행하고, OOXML 패키지의 part 목록을 `ooxml/packageLoaded` custom request로 전달한다. 사용자가 가상 XML 문서를 편집하면 `ooxml/partUpdated`로 변경된 part 본문을 다시 보내고, 서버는 semantic diagnostics를 즉시 갱신한 뒤 설정된 검증 모드에 따라 MS SDK 심층 검증을 예약한다.

## 제공 단위

```text
@ooxml-tools/lsp-server
  - 외부 앱이 직접 설치하고 실행하는 대표 패키지
  - dist/bin.js를 ooxml-lsp 실행 파일로 제공
  - 내부 엔진과 ms-validator wrapper를 번들 또는 의존성으로 포함

@ooxml-tools/ms-validator-bin
  - RID별 ooxml-msvalidator 바이너리 저장 패키지
  - 초기 배포는 단일 패키지에 osx-arm64, osx-x64, linux-x64, win-x64를 포함
  - 설치 크기 최적화가 필요해지면 플랫폼별 optionalDependencies 패키지로 분리
```

`sdk`는 외부 앱의 필수 소비 단위가 아니다. 직접 분석 API가 필요한 사용자를 위한 선택지로 유지하고, LSP 기능을 원하는 앱은 `lsp-server`만 바라보게 한다.

## 실행 방식

외부 앱은 Node child process로 LSP 서버를 실행한다.

```ts
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import {
  createMessageConnection,
  StreamMessageReader,
  StreamMessageWriter,
} from "vscode-jsonrpc/node";

const require = createRequire(import.meta.url);
const server = spawn(process.execPath, [
  require.resolve("@ooxml-tools/lsp-server/dist/bin.js"),
]);

const connection = createMessageConnection(
  new StreamMessageReader(server.stdout),
  new StreamMessageWriter(server.stdin),
);

connection.listen();
```

패키지 로드 후에는 custom request로 패키지 전체 context를 서버에 전달한다.

```ts
await connection.sendRequest("ooxml/packageLoaded", {
  packageId: "file:///sample.xlsx",
  kind: "xlsx",
  parts: [
    {
      path: "xl/workbook.xml",
      contentType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml",
      text: "<workbook/>",
    },
  ],
});
```

## ms-validator 바이너리 탐색

기본 탐색 순서는 다음과 같다.

```text
1. lsp-server 또는 ms-validator 패키지와 같은 scope의 @ooxml-tools/ms-validator-bin
2. lsp-server 패키지 내부 vendor/ms-validator
3. require.resolve("@ooxml-tools/ms-validator-bin/package.json") 기준 경로
```

특수 환경에서는 CLI 옵션이나 환경변수로 바이너리 경로를 직접 지정한다.

```bash
ooxml-lsp --ms-validator-bin "C:\tools\ooxml-msvalidator.exe"
```

```bash
OOXML_MS_VALIDATOR_BIN=/opt/ooxml/ooxml-msvalidator ooxml-lsp
```

## 서버 옵션

```bash
ooxml-lsp \
  --ms-validator-version Microsoft365 \
  --deep-validate on-change
```

| 옵션 | 설명 |
|---|---|
| `--ms-validator-bin <path>` | 사용할 `ooxml-msvalidator` 바이너리 직접 지정 |
| `--ms-validator-version <value>` | `Office2007`부터 `Microsoft365`까지 검증 기준 지정 |
| `--deep-validate <mode>` | `on-change`, `on-save`, `manual` 중 선택 |
| `--no-ms-validator` | MS SDK 심층 검증 비활성화 |

동일한 설정은 환경변수로도 지정할 수 있다.

```text
OOXML_MS_VALIDATOR_BIN
OOXML_MS_VALIDATOR_VERSION
OOXML_DEEP_VALIDATE
OOXML_ENABLE_MS_VALIDATOR=false
```

## 패키징 원칙

- 외부 앱은 `@ooxml-tools/lsp-server` 하나를 직접 의존성으로 등록한다.
- `lsp-server`는 `ms-validator-bin`을 직접 의존성으로 둔다. 번들된 `dist/bin.js`에서도 pnpm/npm 해석 차이 없이 바이너리를 찾기 위함이다.
- `ms-validator`도 `ms-validator-bin`을 직접 의존성으로 둔다. 번들하지 않고 wrapper를 직접 사용하는 경우를 지원하기 위함이다.
- 바이너리가 없거나 현재 OS/arch를 지원하지 않으면 LSP 서버는 semantic diagnostics만 유지하고 MS 검증을 비활성화한다.

## git URL 사용 시 주의점

외부 Electron 앱에서 git URL 의존성을 바로 사용하려면 해당 ref에 `dist/` 산출물과 `packages/ms-validator-bin/<rid>/` 바이너리가 존재해야 한다. 현재 `ms-validator-bin`의 실제 바이너리는 CI 산출물로 생성하고 git에는 커밋하지 않는 정책이므로, 정식 연동은 아래 중 하나를 기준으로 한다.

```text
1. private npm registry 또는 GitHub Packages에 lsp-server와 ms-validator-bin을 publish
2. CI에서 pnpm pack으로 만든 tarball을 release asset으로 제공
3. 내부 검증용 branch에 한해 dist와 바이너리 산출물을 포함
```

개발 중 빠른 확인은 `pnpm link` 또는 workspace 소비로 진행하고, 외부 앱의 재현 가능한 설치는 registry/tarball 배포를 기준으로 잡는다.

## 후속 개선

초기 배포는 단일 `ms-validator-bin` 패키지로 단순하게 시작한다. 설치 용량이 문제가 되면 아래 구조로 분리한다.

```text
@ooxml-tools/ms-validator-bin-win-x64
@ooxml-tools/ms-validator-bin-osx-arm64
@ooxml-tools/ms-validator-bin-osx-x64
@ooxml-tools/ms-validator-bin-linux-x64
```

그 시점에는 `@ooxml-tools/ms-validator-bin`을 메타 패키지로 두고 플랫폼별 패키지를 `optionalDependencies`로 연결한다.
