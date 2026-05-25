import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

export class MsValidatorUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MsValidatorUnavailableError";
  }
}

// Maps Node's process.platform + process.arch to .NET RID.
function toRid(platform: string, arch: string): string | undefined {
  if (platform === "darwin" && arch === "arm64") return "osx-arm64";
  if (platform === "darwin" && arch === "x64") return "osx-x64";
  if (platform === "win32" && arch === "x64") return "win-x64";
  if (platform === "linux" && arch === "x64") return "linux-x64";
  return undefined;
}

// Returns the absolute path to the sidecar binary for the current platform/arch.
export function resolveBinPath(
  platform = process.platform,
  arch = process.arch,
): string {
  const rid = toRid(platform, arch);
  if (rid === undefined) {
    throw new MsValidatorUnavailableError(
      `Unsupported platform/arch: ${platform}/${arch}`,
    );
  }

  const exe = platform === "win32" ? "ooxml-msvalidator.exe" : "ooxml-msvalidator";
  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  // Resolves to packages/ms-validator-bin/<rid>/ from packages/ms-validator/dist/
  const binPath = path.resolve(thisDir, "../../ms-validator-bin", rid, exe);

  if (!fs.existsSync(binPath)) {
    throw new MsValidatorUnavailableError(
      `ms-validator binary not found: ${binPath}`,
    );
  }

  return binPath;
}
