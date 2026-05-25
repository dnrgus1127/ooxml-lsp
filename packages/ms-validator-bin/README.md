# @ooxml-tools/ms-validator-bin

Prebuilt native binaries of the `ooxml-msvalidator` .NET sidecar for each
supported RID.  Binaries are produced by the GitHub Actions matrix workflow
(`.github/workflows/ms-validator-bin.yml`) and are **not committed to git**.

## Directory layout

```
ms-validator-bin/
├─ osx-arm64/ooxml-msvalidator     # macOS Apple Silicon
├─ osx-x64/ooxml-msvalidator       # macOS Intel
├─ linux-x64/ooxml-msvalidator     # Linux x64
└─ win-x64/ooxml-msvalidator.exe   # Windows x64
```

## Building locally

### Prerequisites — AOT mode

AOT produces a small (~25–40 MB), fast-starting binary.  It requires the full
native toolchain for the target RID.

**macOS (AOT)**
```bash
xcode-select --install          # Xcode Command Line Tools
brew install openssl@3 brotli
```

**Linux (AOT)**
```bash
sudo apt-get install -y clang zlib1g-dev libssl-dev brotli
```

**Windows (AOT)**
Visual Studio with the "Desktop development with C++" workload pre-installed.

### Build commands — AOT

On macOS the AOT linker (`clang`) needs to find `libssl`/`libbrotli*` from
Homebrew.  Expose them via `LIBRARY_PATH`:

```bash
cd dotnet/OoxmlValidatorService

# macOS Apple Silicon
DOTNET_ROOT="/opt/homebrew/opt/dotnet/libexec" \
LIBRARY_PATH="/opt/homebrew/opt/openssl@3/lib:/opt/homebrew/opt/brotli/lib:$LIBRARY_PATH" \
dotnet publish -c Release -p:EnableAot=true -r osx-arm64 \
  -o ../../packages/ms-validator-bin/osx-arm64

# macOS Intel
dotnet publish -c Release -p:PublishAot=true -r osx-x64 \
  -o ../../packages/ms-validator-bin/osx-x64

# Linux x64
dotnet publish -c Release -p:PublishAot=true -r linux-x64 \
  -o ../../packages/ms-validator-bin/linux-x64

# Windows x64
dotnet publish -c Release -p:PublishAot=true -r win-x64 \
  -o ../../packages/ms-validator-bin/win-x64
```

### Build commands — JIT single-file (fallback)

Use this when the native AOT toolchain is unavailable.  The binary is larger
(~80–100 MB) but functionally identical.

```bash
cd dotnet/OoxmlValidatorService

# macOS Apple Silicon (JIT)
DOTNET_ROOT="/opt/homebrew/opt/dotnet/libexec" \
dotnet publish -c Release -r osx-arm64 \
  -p:PublishAot=false -p:PublishSingleFile=true \
  -o ../../packages/ms-validator-bin/osx-arm64
```

Replace `osx-arm64` with the desired RID.

## Smoke test

```bash
echo '{"id":"smoke","method":"validate","params":{"packageBytes":"UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==","fileFormatVersion":"Microsoft365"}}' \
  | ./osx-arm64/ooxml-msvalidator
```

Expected (E_LOAD because the ZIP has no `[Content_Types].xml`):

```json
{"id":"smoke","ok":false,"error":{"code":"E_LOAD","message":"Could not determine OOXML package type from [Content_Types].xml"}}
```

## macOS codesign and notarization

All macOS binaries distributed to end users must be signed and notarized to
pass Gatekeeper.

### 1. Code-sign

```bash
codesign --force --options runtime \
  --sign "Developer ID Application: Your Org (TEAMID)" \
  packages/ms-validator-bin/osx-arm64/ooxml-msvalidator

codesign --verify --deep --strict \
  packages/ms-validator-bin/osx-arm64/ooxml-msvalidator
```

### 2. Notarize

```bash
# Wrap in a zip for submission
ditto -c -k --keepParent \
  packages/ms-validator-bin/osx-arm64/ooxml-msvalidator \
  /tmp/ooxml-msvalidator-osx-arm64.zip

xcrun notarytool submit /tmp/ooxml-msvalidator-osx-arm64.zip \
  --apple-id "ci@your-org.com" \
  --password "@keychain:AC_PASSWORD" \
  --team-id "TEAMID" \
  --wait

# Staple the ticket (for offline verification)
xcrun stapler staple \
  packages/ms-validator-bin/osx-arm64/ooxml-msvalidator
```

If the binary is distributed inside an Electron app, plug it into the existing
Electron codesign/notarization pipeline — no additional cost.

## Future: per-RID optionalDependencies packaging

Splitting into `@ooxml-tools/ms-validator-bin-osx-arm64` etc. so npm installs
only the current platform's binary is tracked as a follow-up task (see
docs/14 "선택" under 멀티 RID 매트릭스).  The current single-package layout is
intentional for the initial release.
