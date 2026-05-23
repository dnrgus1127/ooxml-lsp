import { unzipSync } from "fflate";

// ─── Public types ─────────────────────────────────────────────────────────────

export interface ReadOpcOptions {
  /**
   * Maximum allowed ratio of uncompressedSize / compressedSize per entry.
   * Entries exceeding this ratio are rejected as potential decompression bombs.
   * @default 100
   */
  maxEntryRatio?: number;
  /**
   * Maximum total uncompressed size in bytes across all entries.
   * @default 256 * 1024 * 1024 (256 MB)
   */
  maxTotalBytes?: number;
}

export interface ReadOpcResult {
  /** Normalized part paths → raw bytes. Paths have no leading slash. */
  parts: Map<string, Uint8Array>;
}

// ─── Error ────────────────────────────────────────────────────────────────────

export class OpcReadError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OpcReadError";
  }
}

// ─── ZIP parsing constants ────────────────────────────────────────────────────

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const EOCD_MIN_SIZE = 22;
const CD_HEADER_BASE = 46;

// ─── Binary helpers ───────────────────────────────────────────────────────────

function u16(buf: Uint8Array, offset: number): number {
  return (buf[offset]! | (buf[offset + 1]! << 8)) >>> 0;
}

function u32(buf: Uint8Array, offset: number): number {
  return (
    (buf[offset]! |
      (buf[offset + 1]! << 8) |
      (buf[offset + 2]! << 16) |
      (buf[offset + 3]! << 24)) >>>
    0
  );
}

function bytesToString(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    s += String.fromCharCode(bytes[i]!);
  }
  return s;
}

// ─── Central directory parser ─────────────────────────────────────────────────

interface EntryMeta {
  nameBytes: Uint8Array;
  compressedSize: number;
  uncompressedSize: number;
}

function findEocd(data: Uint8Array): number {
  // Search backwards allowing up to 64 KB of ZIP comment
  const maxSearchBack = Math.min(data.length - EOCD_MIN_SIZE, 0xffff);
  for (let i = 0; i <= maxSearchBack; i++) {
    const pos = data.length - EOCD_MIN_SIZE - i;
    if (u32(data, pos) === EOCD_SIG) return pos;
  }
  return -1;
}

function parseCentralDirectory(data: Uint8Array): EntryMeta[] {
  const eocdPos = findEocd(data);
  if (eocdPos === -1) {
    throw new OpcReadError("Not a valid ZIP file: End of Central Directory record not found");
  }

  const numEntries = u16(data, eocdPos + 10);
  const cdOffset = u32(data, eocdPos + 16);

  const entries: EntryMeta[] = [];
  let pos = cdOffset;

  for (let i = 0; i < numEntries; i++) {
    if (pos + CD_HEADER_BASE > data.length) {
      throw new OpcReadError(`Central directory entry ${i} out of bounds`);
    }
    if (u32(data, pos) !== CD_SIG) {
      throw new OpcReadError(
        `Invalid central directory signature at offset ${pos}`,
      );
    }

    const compressedSize = u32(data, pos + 20);
    const uncompressedSize = u32(data, pos + 24);
    const nameLen = u16(data, pos + 28);
    const extraLen = u16(data, pos + 30);
    const commentLen = u16(data, pos + 32);

    const nameBytes = data.slice(pos + CD_HEADER_BASE, pos + CD_HEADER_BASE + nameLen);
    entries.push({ nameBytes, compressedSize, uncompressedSize });

    pos += CD_HEADER_BASE + nameLen + extraLen + commentLen;
  }

  return entries;
}

// ─── Security checks ──────────────────────────────────────────────────────────

/**
 * Returns true if the raw entry name bytes indicate a ZIP slip attack:
 * - Starts with `/` (absolute path)
 * - Contains `..` (directory traversal)
 * - Contains `\` (Windows path separator that could be used for traversal)
 */
function isZipSlip(nameBytes: Uint8Array): boolean {
  // Leading slash: '/' = 0x2F
  if (nameBytes.length > 0 && nameBytes[0] === 0x2f) return true;

  for (let i = 0; i < nameBytes.length; i++) {
    const b = nameBytes[i]!;
    // Backslash: '\' = 0x5C
    if (b === 0x5c) return true;
    // Check '..' (0x2E 0x2E)
    if (b === 0x2e && i + 1 < nameBytes.length && nameBytes[i + 1] === 0x2e) {
      return true;
    }
  }

  return false;
}

// ─── Path normalization ───────────────────────────────────────────────────────

function normalizePath(name: string): string {
  return name.replace(/\\/g, "/").replace(/^\/+/, "");
}

// ─── Main ─────────────────────────────────────────────────────────────────────

/**
 * Reads an OPC ZIP package, applying security guards before decompression.
 *
 * Throws {@link OpcReadError} if:
 * - The input is not a valid ZIP
 * - A ZIP slip attack is detected (path traversal or absolute paths)
 * - A decompression bomb is detected (entry ratio or total size exceeded)
 */
export function readOpcPackage(
  input: Uint8Array | ArrayBuffer,
  options?: ReadOpcOptions,
): ReadOpcResult {
  const maxEntryRatio = options?.maxEntryRatio ?? 100;
  const maxTotalBytes = options?.maxTotalBytes ?? 256 * 1024 * 1024;

  const data = input instanceof ArrayBuffer ? new Uint8Array(input) : input;

  // ── Step 1: parse central directory (no decompression) ──────────────────
  const entries = parseCentralDirectory(data);

  let totalUncompressed = 0;

  for (const entry of entries) {
    // ── ZIP slip check ───────────────────────────────────────────────────
    if (isZipSlip(entry.nameBytes)) {
      const name = bytesToString(entry.nameBytes);
      throw new OpcReadError(
        `ZIP slip attack detected: entry "${name}" contains path traversal`,
      );
    }

    // ── Entry ratio check (skip directories and stored-empty entries) ────
    if (entry.compressedSize > 0 && entry.uncompressedSize > entry.compressedSize) {
      const ratio = entry.uncompressedSize / entry.compressedSize;
      if (ratio > maxEntryRatio) {
        const name = bytesToString(entry.nameBytes);
        throw new OpcReadError(
          `Decompression bomb detected in entry "${name}": ratio ${ratio.toFixed(1)} exceeds limit ${maxEntryRatio}`,
        );
      }
    }

    // ── Total size check ─────────────────────────────────────────────────
    totalUncompressed += entry.uncompressedSize;
    if (totalUncompressed > maxTotalBytes) {
      throw new OpcReadError(
        `Decompression bomb detected: total uncompressed size ${totalUncompressed} bytes exceeds limit ${maxTotalBytes} bytes`,
      );
    }
  }

  // ── Step 2: decompress (all security checks passed) ─────────────────────
  const unzipped = unzipSync(data);

  const parts = new Map<string, Uint8Array>();
  for (const [name, bytes] of Object.entries(unzipped)) {
    const normalized = normalizePath(name);
    // Skip directory entries (empty name after normalization or trailing slash)
    if (normalized && !normalized.endsWith("/")) {
      parts.set(normalized, bytes);
    }
  }

  return { parts };
}
