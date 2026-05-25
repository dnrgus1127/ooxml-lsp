#!/usr/bin/env bash
# Usage: codesign-msvalidator.sh <rid> <signing-identity>
# Environment: APPLE_DEVELOPER_ID overrides <signing-identity> when set.
set -euo pipefail

RID="${1:?RID required (osx-arm64 or osx-x64)}"
IDENTITY="${APPLE_DEVELOPER_ID:-${2:?signing identity required}}"

BINARY="packages/ms-validator-bin/${RID}/ooxml-msvalidator"

if [[ ! -f "$BINARY" ]]; then
  echo "Binary not found: $BINARY" >&2
  exit 1
fi

codesign --force --options runtime --timestamp --sign "$IDENTITY" "$BINARY"
codesign --verify --verbose=2 "$BINARY"
echo "codesign OK: $BINARY"
