# @ooxml-tools/lsp-server

OOXML 패키지를 LSP diagnostics, hover, completion, definition으로 제공하는 Node 기반 language server입니다. 외부 Electron 앱은 이 패키지의 `ooxml-lsp` 실행 파일을 child process로 띄워 사용합니다.

## 실행

```bash
ooxml-lsp
```

ms-validator 바이너리를 직접 지정해야 하는 환경에서는 옵션이나 환경변수를 사용합니다.

```bash
ooxml-lsp --ms-validator-bin "C:\tools\ooxml-msvalidator.exe"
```

```bash
OOXML_MS_VALIDATOR_BIN=/opt/ooxml/ooxml-msvalidator ooxml-lsp
```

## 옵션

| 옵션 | 설명 |
|---|---|
| `--ms-validator-bin <path>` | 사용할 `ooxml-msvalidator` 바이너리 직접 지정 |
| `--ms-validator-version <value>` | `Office2007`, `Office2010`, `Office2013`, `Office2016`, `Office2019`, `Microsoft365` |
| `--deep-validate <mode>` | `on-change`, `on-save`, `manual` |
| `--no-ms-validator` | MS Open XML SDK 심층 검증 비활성화 |

## Custom request

LSP 표준 요청만으로는 ZIP 패키지 전체 context를 전달하기 어렵기 때문에 아래 custom request를 사용합니다.

```text
ooxml/packageLoaded
ooxml/partUpdated
ooxml/deepValidate
```

자세한 외부 앱 연동 방식은 `docs/15-external-lsp-distribution.md`를 참고합니다.
