# OOXML LSP

OOXML SDK + Language Server Protocol + VS Code extension monorepo.

## Documentation

See the [`docs/`](./docs/README.md) directory for full design documentation.

## Development

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Lint
pnpm lint

# Type-check
pnpm typecheck
```

## Package Structure

```
packages/
  ooxml-core/        # Core OPC/OOXML parsing engine
  test-fixtures/     # Shared test fixtures (xlsx, docx, pptx)
```
