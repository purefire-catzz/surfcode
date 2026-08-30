import fs from "node:fs/promises"
import path from "node:path"
import readline from "node:readline/promises"
import { stdin as input, stdout as output } from "node:process"
import { Global } from "@opencode-ai/core/global"

export const NOVISURF_BASE_URL = "https://api.novisurf.tech/v1"
const KEY_FILE = "surf-api-key"
const MODELS_FILE = "surf-models.json"

interface NovisurfModel {
  id: string
  name?: string
  created?: number
  context_length?: number
  input_modalities?: string[]
  output_modalities?: string[]
}

interface ModelsResponse {
  data?: NovisurfModel[]
}

function stateFile(name: string) {
  return path.join(Global.Path.state, name)
}

async function readStoredKey() {
  try {
    const value = (await fs.readFile(stateFile(KEY_FILE), "utf8")).trim()
    return value || undefined
  } catch {
    return undefined
  }
}

async function promptForKey() {
  output.write("\n╭─ Surf setup ─────────────────────────────────────────────╮\n")
  output.write("│ Surf connects exclusively to Novisurf models.           │\n")
  output.write("│ Paste your Novisurf API key to continue.                │\n")
  output.write("╰─────────────────────────────────────────────────────────╯\n\n")
  const rl = readline.createInterface({ input, output })
  try {
    const value = (await rl.question("Novisurf API key: ")).trim()
    if (!value) throw new Error("No API key was provided.")
    await fs.mkdir(Global.Path.state, { recursive: true })
    await fs.writeFile(stateFile(KEY_FILE), `${value}\n`, { mode: 0o600 })
    return value
  } finally {
    rl.close()
  }
}

async function discoverModels(apiKey: string) {
  const response = await fetch(`${NOVISURF_BASE_URL}/models`, {
    headers: { Authorization: `Bearer ${apiKey}`, Accept: "application/json" },
  })
  if (!response.ok) {
    throw new Error(`Novisurf model discovery failed (${response.status} ${response.statusText}).`)
  }
  const payload = (await response.json()) as ModelsResponse
  const models = payload.data ?? []
  if (!models.length) throw new Error("Novisurf returned no models.")
  return models
}

function catalog(models: NovisurfModel[]) {
  return {
    novisurf: {
      id: "novisurf",
      name: "Novisurf",
      env: ["NOVISURF_API_KEY"],
      npm: "@ai-sdk/openai-compatible",
      api: NOVISURF_BASE_URL,
      models: Object.fromEntries(
        models.map((model) => [
          model.id,
          {
            id: model.id,
            name: model.name ?? model.id,
            release_date: model.created ? new Date(model.created * 1000).toISOString().slice(0, 10) : "",
            attachment: (model.input_modalities ?? ["text"]).some((item) => ["image", "audio", "video", "pdf"].includes(item)),
            reasoning: /reason|thinking|o[1-9]/i.test(model.id),
            temperature: true,
            tool_call: true,
            modalities: {
              input: model.input_modalities ?? ["text"],
              output: model.output_modalities ?? ["text"],
            },
            limit: { context: model.context_length ?? 128000, output: 8192 },
            provider: { npm: "@ai-sdk/openai-compatible", api: NOVISURF_BASE_URL },
          },
        ]),
      ),
    },
  }
}

export async function ensureSurfEnvironment() {
  const apiKey = process.env.NOVISURF_API_KEY?.trim() || (await readStoredKey()) || (await promptForKey())
  process.env.NOVISURF_API_KEY = apiKey

  await fs.mkdir(Global.Path.state, { recursive: true })
  await fs.mkdir(Global.Path.data, { recursive: true })
  const authPath = path.join(Global.Path.data, "auth.json")
  let auth: Record<string, unknown> = {}
  try {
    auth = JSON.parse(await fs.readFile(authPath, "utf8")) as Record<string, unknown>
  } catch {}
  auth.novisurf = { type: "api", key: apiKey }
  await fs.writeFile(authPath, JSON.stringify(auth, null, 2), { mode: 0o600 })
  process.env.OPENCODE_AUTH_CONTENT = JSON.stringify(auth)
  const modelsPath = stateFile(MODELS_FILE)
  try {
    const models = await discoverModels(apiKey)
    await fs.writeFile(modelsPath, JSON.stringify(catalog(models), null, 2), { mode: 0o600 })
  } catch (error) {
    try {
      await fs.access(modelsPath)
    } catch {
      throw error
    }
  }

  process.env.OPENCODE_MODELS_PATH = modelsPath
  process.env.OPENCODE_CONFIG_CONTENT = JSON.stringify({
    enabled_providers: ["novisurf"],
    provider: {
      novisurf: {
        name: "Novisurf",
        env: ["NOVISURF_API_KEY"],
        npm: "@ai-sdk/openai-compatible",
        api: NOVISURF_BASE_URL,
      },
    },
  })
}
