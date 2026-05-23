// Minimal vscode mock for unit tests (no real VS Code host available).
// Only the surface used by src/client/index.ts is mocked here.

export const TransportKind = {
  stdio: 0,
  ipc: 1,
  pipe: 2,
  socket: 3,
} as const;

export const workspace = {
  registerTextDocumentContentProvider: () => ({ dispose: () => undefined }),
};

export const window = {
  showInformationMessage: () => undefined,
};

export const commands = {
  registerCommand: () => ({ dispose: () => undefined }),
};

export const Uri = {
  parse: (s: string) => ({ toString: () => s }),
};
