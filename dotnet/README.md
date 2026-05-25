# dotnet/ — OOXML Validator Sidecar

Native AOT .NET binary that validates OOXML packages via the MS Open XML SDK.
Communicates with the Node.js wrapper (`@ooxml-tools/ms-validator`) over
stdin/stdout using a line-delimited NDJSON protocol.

## Project structure

```
dotnet/
└─ OoxmlValidatorService/
   ├─ OoxmlValidatorService.csproj   # .NET 10 + PublishAot=true
   ├─ Program.cs                     # stdin NDJSON loop, stdout response
   ├─ Models.cs                      # Protocol record types + JSON source-gen context
   ├─ Validate.cs                    # OpenXmlValidator wrapper + package-type detection
   ├─ Errors.cs                      # ValidationErrorInfo → Diagnostic mapping
   └─ FileFormatVersion.cs           # FileFormatVersion string → SDK enum mapping
```

## Prerequisites

- .NET SDK 10.x (or later) — `dotnet --version`
- Native AOT toolchain for your RID:
  - **macOS**: Xcode Command Line Tools (`xcode-select --install`)
  - **Linux**: `clang`, `zlib1g-dev`
  - **Windows**: Visual Studio with C++ workload

## Build — JIT (development)

```bash
cd dotnet/OoxmlValidatorService
dotnet build -c Release
dotnet run                         # reads NDJSON from stdin
```

## Publish — Native AOT (distribution)

Replace `<RID>` with one of the RIDs from the matrix below.

```bash
cd dotnet/OoxmlValidatorService
dotnet publish -c Release \
  -p:PublishAot=true \
  -r <RID> \
  -o ../../packages/ms-validator-bin/<RID>
```

### RID matrix

| Platform        | RID           | Output binary                          |
|-----------------|---------------|----------------------------------------|
| macOS Apple Silicon | `osx-arm64` | `ooxml-msvalidator`                  |
| macOS Intel     | `osx-x64`     | `ooxml-msvalidator`                    |
| Windows x64     | `win-x64`     | `ooxml-msvalidator.exe`                |
| Linux x64       | `linux-x64`   | `ooxml-msvalidator`                    |

### Example — osx-arm64

```bash
dotnet publish -c Release -p:PublishAot=true -r osx-arm64 \
  -o ../../packages/ms-validator-bin/osx-arm64
```

## Smoke test

```bash
# Empty ZIP → expect E_LOAD error response
echo '{"id":"smoke","method":"validate","params":{"packageBytes":"UEsFBgAAAAAAAAAAAAAAAAAAAAAAAA==","fileFormatVersion":"Microsoft365"}}' \
  | ./packages/ms-validator-bin/osx-arm64/ooxml-msvalidator
```

Expected output (error because the ZIP has no [Content_Types].xml):

```json
{"id":"smoke","ok":false,"error":{"code":"E_LOAD","message":"Could not determine OOXML package type from [Content_Types].xml"}}
```

## AOT fallback

If AOT compilation fails (e.g. missing native toolchain), publish without AOT:

```bash
dotnet publish -c Release -r osx-arm64 --self-contained \
  -p:PublishAot=false -p:PublishSingleFile=true \
  -o ../../packages/ms-validator-bin/osx-arm64
```

The binary will be larger (~80–100 MB) but functionally identical.

## TargetFramework note

The csproj currently targets `net10.0` because the local dev environment has
.NET 10.0.107.  The originally intended LTS target is `net8.0`.  Switch back
once a .NET 8 SDK is provisioned on CI.
