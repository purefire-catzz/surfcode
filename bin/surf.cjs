#!/usr/bin/env node
const { spawn } = require("node:child_process")
const { existsSync } = require("node:fs")
const { join } = require("node:path")

const candidates = [
  join(__dirname, "../runtime/surf-linux-x64"),
  join(__dirname, "../packages/cli/dist/cli-linux-x64/bin/lildax"),
  join(__dirname, "../packages/cli/dist/cli-linux-x64-baseline/bin/lildax"),
]
const binary = candidates.find(existsSync)
if (!binary) {
  console.error("Surf runtime is missing. Reinstall the package or build from source with `bun run --cwd packages/cli build -- --single`.")
  process.exit(1)
}
const child = spawn(binary, process.argv.slice(2), { stdio: "inherit" })
child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal)
  process.exit(code ?? 1)
})
