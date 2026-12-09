import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"

const read = (path: string): string => readFileSync(fileURLToPath(new URL(path, import.meta.url)), "utf8")

const manifest = JSON.parse(read("../package.json"))
const releasePleaseManifest = JSON.parse(read("../.release-please-manifest.json"))
const buildScript = read("../scripts/build.ts")
const rootEntrypoint = read("../tui.js").trim()

describe("package manifest", () => {
  test("publishes only the intended runtime roots", () => {
    expect(manifest.files).toEqual(["dist/", "tui.js"])
  })

  test("builds before packing without consumer build hooks", () => {
    expect(manifest.scripts.prepack).toBe("bun run build")
    for (const hook of ["preinstall", "install", "postinstall"]) {
      expect(manifest.scripts[hook]).toBeUndefined()
    }
  })

  test("exposes the server and TUI entrypoints", () => {
    expect(manifest.type).toBe("module")
    expect(manifest.exports).toEqual({ ".": "./dist/server.js", "./tui": "./dist/tui.js" })
    expect(rootEntrypoint).toBe('export { default } from "./dist/tui.js"')
  })

  test("declares host compatibility without installing a second runtime", () => {
    expect(manifest.dependencies ?? {}).toEqual({})
    expect(manifest.peerDependencies).toEqual({
      "@opentui/core": "^0.8.0",
      "@opentui/solid": "^0.8.0",
      "solid-js": "^1.9.17",
    })
    for (const name of Object.keys(manifest.peerDependencies)) {
      expect(manifest.peerDependenciesMeta[name]).toEqual({ optional: true })
    }
  })

  test("pins the development SDK, OpenTUI, and Solid", () => {
    expect(manifest.devDependencies["@opencode/plugin"]).toBe("2.1.2")
    for (const name of ["@opentui/core", "@opentui/keymap", "@opentui/solid"]) {
      expect(manifest.devDependencies[name]).toBe("0.8.0")
    }
    expect(manifest.devDependencies["solid-js"]).toBe("1.9.17")
  })

  test("keeps the released version in step with release-please", () => {
    expect(manifest.version).toBe(releasePleaseManifest["."])
    expect(manifest.version).toMatch(/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/)
  })

  test("points at the canonical repository", () => {
    expect(manifest.repository).toEqual({
      type: "git",
      url: "git+https://github.com/mihaellenic/opencode-tokscope.git",
    })
  })

  test("keeps host runtimes external", () => {
    for (const runtime of [
      "@opencode/plugin",
      "@opencode/plugin/*",
      "@opentui/core",
      "@opentui/solid",
      "solid-js",
    ]) {
      expect(buildScript).toContain(`"${runtime}"`)
    }
  })
})
