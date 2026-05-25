import type { PackageKind } from "@ooxml-tools/ooxml-core";
export type { FileFormatVersion } from "@ooxml-tools/ms-validator";

// ─── Custom request method names ──────────────────────────────────────────────

/** Sent by the VS Code extension when a new OOXML package is opened. */
export const OOXML_PACKAGE_LOADED = "ooxml/packageLoaded";

/** Sent by the VS Code extension when a virtual part document is edited. */
export const OOXML_PART_UPDATED = "ooxml/partUpdated";

/** Sent by the VS Code extension to trigger an immediate MS deep validation. */
export const OOXML_DEEP_VALIDATE = "ooxml/deepValidate";

// ─── Parameter types ──────────────────────────────────────────────────────────

export interface PartDescriptorParam {
  /** Part path within the package, e.g. `"xl/workbook.xml"`. */
  path: string;
  /** IANA content type for the part. */
  contentType: string;
  /** UTF-8 text content of the part (omit for binary parts). */
  text?: string | undefined;
}

/**
 * Parameters for the `ooxml/packageLoaded` request.
 * The extension sends all readable parts up-front so the server can
 * build its in-memory graph and publish initial diagnostics.
 */
export interface PackageLoadedParams {
  /** Stable identifier for this package (e.g. the file URI of the zip). */
  packageId: string;
  /** OOXML format kind, auto-detected by the extension. */
  kind: PackageKind;
  /** All parts the extension could extract from the zip. */
  parts: PartDescriptorParam[];
}

/**
 * Parameters for the `ooxml/partUpdated` request.
 * Sent after the user edits a virtual part document.
 */
export interface PartUpdatedParams {
  /** Package this part belongs to. */
  packageId: string;
  /** Part path that was changed. */
  path: string;
  /** New full text of the part. */
  text: string;
}

/**
 * Parameters for the `ooxml/deepValidate` request.
 * Triggers an immediate MS SDK validation, bypassing debounce.
 */
export interface DeepValidateParams {
  /** Package to validate. */
  packageId: string;
}
