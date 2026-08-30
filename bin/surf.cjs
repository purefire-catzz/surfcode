#!/usr/bin/env node
const childProcess = require("node:child_process")
const fs = require("node:fs")
const https = require("node:https")
const os = require("node:os")
const path = require("node:path")

const root = path.join(__dirname, "..")
const platform = process.platform === "win32" ? "windows" : process.platform
const arch = process.arch === "arm64" ? "arm64" : "x64"
const extension = platform === "windows" ? ".exe" : ""
const asset = `surf-${platform}-${arch}${extension}`
const runtimeDir = path.join(root, "runtime")
const target = path.join(runtimeDir, asset)
const releaseUrl = `https://github.com/purefire-catzz/surfcode/releases/download/v0.1.0/${asset}`

function localCandidates() {
  return [
    target,
    path.join(root, "packages/cli/dist", `cli-${platform}-${arch}`, "bin", platform === "windows" ? "lildax.exe" : "lildax"),
    path.join(root, "packages/cli/dist", `cli-${platform}-${arch}-baseline`, "bin", platform === "windows" ? "lildax.exe" : "lildax"),
  ]
}

function download(url, destination) {
  return new Promise((resolve, reject) => {
    const request = https.get(url, { headers: { "User-Agent": "surf-cli" } }, (response) => {
      if (response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        response.resume()
        return download(response.headers.location, destination).then(resolve, reject)
      }
      if (response.statusCode !== 200) {
        response.resume()
        return reject(new Error(`Surf runtime download failed (${response.statusCode}).`))
      }
      fs.mkdirSync(path.dirname(destination), { recursive: true })
      const stream = fs.createWriteStream(destination, { mode: 0o755 })
      response.pipe(stream)
      stream.on("finish", () => stream.close(resolve))
      stream.on("error", reject)
    })
    request.on("error", reject)
  })
}

async function main() {
  let binary = localCandidates().find(fs.existsSync)
  if (!binary) {
    if (platform !== "linux" && platform !== "windows") {
      throw new Error(`Surf currently ships runtime binaries for Linux x64 and Windows x64. Detected ${os.platform()} ${os.arch()}.`)
    }
    console.log(`Downloading Surf runtime for ${platform} ${arch}...`)
    await download(releaseUrl, target)
    binary = target
  }
  if (platform !== "windows") fs.chmodSync(binary, 0o755)
  const child = childProcess.spawn(binary, process.argv.slice(2), { stdio: "inherit", windowsHide: false })
  child.on("error", (error) => {
    console.error(error.message)
    process.exit(1)
  })
  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal)
    process.exit(code ?? 1)
  })
}

main().catch((error) => {
  console.error(`Surf could not start: ${error.message}`)
  process.exit(1)
})
