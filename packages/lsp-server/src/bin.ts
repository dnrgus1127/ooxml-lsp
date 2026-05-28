#!/usr/bin/env node
import { createServer } from "./server.js";
import type { DeepValidateMode, ServerOptions } from "./server.js";
import type { FileFormatVersion } from "./protocol.js";

const FILE_FORMAT_VERSIONS = [
  "Office2007",
  "Office2010",
  "Office2013",
  "Office2016",
  "Office2019",
  "Microsoft365",
] as const satisfies readonly FileFormatVersion[];

const DEEP_VALIDATE_MODES = [
  "on-change",
  "on-save",
  "manual",
] as const satisfies readonly DeepValidateMode[];

interface CliOptions extends ServerOptions {
  help?: boolean;
}

function readValue(argv: string[], index: number, name: string): {
  value: string;
  nextIndex: number;
} {
  const current = argv[index];
  const prefix = `${name}=`;
  if (current !== undefined && current.startsWith(prefix)) {
    return { value: current.slice(prefix.length), nextIndex: index };
  }

  const value = argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`${name} requires a value`);
  }

  return { value, nextIndex: index + 1 };
}

function isFileFormatVersion(value: string): value is FileFormatVersion {
  return FILE_FORMAT_VERSIONS.includes(value as FileFormatVersion);
}

function isDeepValidateMode(value: string): value is DeepValidateMode {
  return DEEP_VALIDATE_MODES.includes(value as DeepValidateMode);
}

const LSP_TRANSPORT_FLAG_PATTERNS: readonly RegExp[] = [
  /^--stdio$/,
  /^--node-ipc$/,
  /^--socket(=\d+)?$/,
  /^--pipe(=.*)?$/,
  /^--clientProcessId(=.+)?$/,
];

function isLspTransportFlag(arg: string | undefined): boolean {
  if (arg === undefined) return false;
  return LSP_TRANSPORT_FLAG_PATTERNS.some((pattern) => pattern.test(arg));
}

export function parseCliOptions(
  argv = process.argv.slice(2),
  env: NodeJS.ProcessEnv = process.env,
): CliOptions {
  const options: CliOptions = {};

  if (env.OOXML_MS_VALIDATOR_BIN !== undefined && env.OOXML_MS_VALIDATOR_BIN !== "") {
    options.msValidatorBinPath = env.OOXML_MS_VALIDATOR_BIN;
  }
  if (env.OOXML_ENABLE_MS_VALIDATOR === "false" || env.OOXML_ENABLE_MS_VALIDATOR === "0") {
    options.enableMsValidator = false;
  }
  if (env.OOXML_MS_VALIDATOR_VERSION !== undefined && env.OOXML_MS_VALIDATOR_VERSION !== "") {
    if (!isFileFormatVersion(env.OOXML_MS_VALIDATOR_VERSION)) {
      throw new Error(`Unsupported OOXML_MS_VALIDATOR_VERSION: ${env.OOXML_MS_VALIDATOR_VERSION}`);
    }
    options.fileFormatVersion = env.OOXML_MS_VALIDATOR_VERSION;
  }
  if (env.OOXML_DEEP_VALIDATE !== undefined && env.OOXML_DEEP_VALIDATE !== "") {
    if (!isDeepValidateMode(env.OOXML_DEEP_VALIDATE)) {
      throw new Error(`Unsupported OOXML_DEEP_VALIDATE: ${env.OOXML_DEEP_VALIDATE}`);
    }
    options.deepValidate = env.OOXML_DEEP_VALIDATE;
  }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") {
      options.help = true;
      continue;
    }
    if (arg === "--no-ms-validator") {
      options.enableMsValidator = false;
      continue;
    }
    if (arg === "--ms-validator-bin" || arg?.startsWith("--ms-validator-bin=") === true) {
      const result = readValue(argv, i, "--ms-validator-bin");
      options.msValidatorBinPath = result.value;
      i = result.nextIndex;
      continue;
    }
    if (arg === "--ms-validator-version" || arg?.startsWith("--ms-validator-version=") === true) {
      const result = readValue(argv, i, "--ms-validator-version");
      if (!isFileFormatVersion(result.value)) {
        throw new Error(`Unsupported --ms-validator-version: ${result.value}`);
      }
      options.fileFormatVersion = result.value;
      i = result.nextIndex;
      continue;
    }
    if (arg === "--deep-validate" || arg?.startsWith("--deep-validate=") === true) {
      const result = readValue(argv, i, "--deep-validate");
      if (!isDeepValidateMode(result.value)) {
        throw new Error(`Unsupported --deep-validate: ${result.value}`);
      }
      options.deepValidate = result.value;
      i = result.nextIndex;
      continue;
    }
    if (isLspTransportFlag(arg)) {
      // vscode-languageserver가 process.argv에서 직접 읽는 transport 플래그
      // (`--stdio`, `--node-ipc`, `--socket={n}`, `--pipe=...`, `--clientProcessId=...`)
      // 는 ooxml-lsp CLI에서 소비하지 않고 그대로 통과시킨다.
      continue;
    }

    throw new Error(`Unknown option: ${String(arg)}`);
  }

  return options;
}

function printHelp(): void {
  process.stdout.write(`Usage: ooxml-lsp [options]

Options:
  --ms-validator-bin <path>       Use a specific ooxml-msvalidator binary.
  --ms-validator-version <value>  Office2007, Office2010, Office2013, Office2016, Office2019, Microsoft365.
  --deep-validate <mode>          on-change, on-save, or manual.
  --no-ms-validator               Disable MS Open XML SDK validation.
  -h, --help                      Show this help.

Environment:
  OOXML_MS_VALIDATOR_BIN
  OOXML_MS_VALIDATOR_VERSION
  OOXML_DEEP_VALIDATE
  OOXML_ENABLE_MS_VALIDATOR=false
`);
}

let options: CliOptions;
try {
  options = parseCliOptions();
} catch (err) {
  process.stderr.write(`${err instanceof Error ? err.message : String(err)}\n`);
  process.exit(1);
}
if (options.help === true) {
  printHelp();
  process.exit(0);
}

const { help: _help, ...serverOptions } = options;
const connection = createServer(undefined, serverOptions);
connection.listen();
