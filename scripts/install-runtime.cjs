#!/usr/bin/env node
const { execFileSync } = require("node:child_process")
const { existsSync, mkdirSync } = require("node:fs")
const { join } = require("node:path")

if (process.env.SURF_SKIP_RUNTIME === "1") process.exit(0)

if (process.platform !== "linux" || process.arch !== "x64") {
  console.warn("Surf currently ships a Linux x64 runtime. Build from source on other platforms.")
  process.exit(0)
}

const root = join(__dirname, "..")
const runtimeDir = join(root, "runtime")
const target = join(runtimeDir, "surf-linux-x64")
if (existsSync(target)) process.exit(0)
mkdirSync(runtimeDir, { recursive: true })
const url = "https://github.com/purefire-catzz/surfcode/releases/download/v0.1.0/surf-linux-x64"
console.log(`Downloading Surf runtime from ${url}`)
execFileSync("curl", ["-fsSL", "--retry", "3", "-o", target, url], { stdio: "inherit" })
execFileSync("chmod", ["+x", target])
