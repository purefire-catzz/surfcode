# Surf

Surf is a Surf-branded fork of [OpenCode](https://github.com/anomalyco/opencode) configured to use **Novisurf exclusively**.

## First run

Run the CLI with `surf`. If `NOVISURF_API_KEY` is not already present and no saved key exists, Surf displays a first-run setup panel and asks for the key. The key is stored with mode `0600` under Surf’s state directory and is reused on later launches.

Surf then requests the available models from `https://api.novisurf.tech/v1/models`, writes a local model catalog, and starts the existing TUI with only the `novisurf` provider enabled.

## Configuration

The following environment variable is supported:

```bash
export NOVISURF_API_KEY=ns_...
```

The provider base URL is fixed to `https://api.novisurf.tech/v1`; Surf does not expose the upstream provider catalog or allow alternate providers through the generated runtime configuration.

## Development

This repository uses the upstream Bun workspace. From the repository root:

```bash
bun install
bun run packages/cli/src/index.ts
```

The CLI package exposes the `surf` binary when built and installed.

## Attribution

Surf is derived from OpenCode and retains the upstream MIT license. See `LICENSE` for the full license text.
