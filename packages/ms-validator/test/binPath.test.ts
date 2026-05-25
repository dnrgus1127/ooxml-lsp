import { describe, it, expect } from "vitest";
import { MsValidatorUnavailableError } from "../src/binPath.js";

// We can't test resolveBinPath directly (binary doesn't exist in CI),
// but we can verify the error type and platform/arch mapping logic via the error.
describe("binPath", () => {
  it("MsValidatorUnavailableError has correct name", () => {
    const err = new MsValidatorUnavailableError("test");
    expect(err.name).toBe("MsValidatorUnavailableError");
    expect(err.message).toBe("test");
    expect(err).toBeInstanceOf(Error);
  });

  it("throws MsValidatorUnavailableError for unsupported platform", async () => {
    const { resolveBinPath } = await import("../src/binPath.js");
    expect(() => resolveBinPath("freebsd", "x64")).toThrow(MsValidatorUnavailableError);
  });

  it("throws MsValidatorUnavailableError for unsupported arch", async () => {
    const { resolveBinPath } = await import("../src/binPath.js");
    expect(() => resolveBinPath("linux", "arm")).toThrow(MsValidatorUnavailableError);
  });

  it("resolves a path string for darwin-arm64 when binary is present, or throws MsValidatorUnavailableError when absent", async () => {
    const { resolveBinPath } = await import("../src/binPath.js");
    try {
      const p = resolveBinPath("darwin", "arm64");
      expect(typeof p).toBe("string");
    } catch (err) {
      expect(err).toBeInstanceOf(MsValidatorUnavailableError);
    }
  });
});
