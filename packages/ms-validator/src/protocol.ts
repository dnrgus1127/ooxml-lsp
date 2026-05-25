// NDJSON protocol types for Node ↔ .NET sidecar communication.

export type FileFormatVersion =
  | "Office2007"
  | "Office2010"
  | "Office2013"
  | "Office2016"
  | "Office2019"
  | "Microsoft365";

export interface MsValidateRequest {
  id: string;
  method: "validate";
  params: {
    packageBytes: string; // base64-encoded ZIP
    fileFormatVersion: FileFormatVersion;
  };
}

export interface MsValidationErrorInfo {
  severity: "error" | "warning";
  code: string;
  message: string;
  partUri: string;
  xpath?: string;
  line?: number;
  column?: number;
}

export interface MsValidateResponse {
  id: string;
  ok: true;
  diagnostics: MsValidationErrorInfo[];
}

export interface MsErrorResponse {
  id: string;
  ok: false;
  error: { code: string; message: string };
}

export type MsResponse = MsValidateResponse | MsErrorResponse;
