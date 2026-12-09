import { describe, expect, test } from "bun:test"
import { entryLines, headingLine, NO_QUALIFYING_MESSAGE, type WidgetEntry } from "../src/sidebar/layout"

describe("headingLine", () => {
  test("reproduces the spec heading at 37 columns", () => {
    expect(headingLine(37)).toEqual(["TokScope · Today            tok/s   $"])
  })

  test("moves the unit to its own line at narrow widths", () => {
    expect(headingLine(19)).toEqual(["TokScope · Today", "          tok/s   $"])
  })
})

describe("entryLines", () => {
  const entries: WidgetEntry[] = [
    { model: "DeepSeek V4.1 Flash", provider: "Ollama Cloud", median: 133, cost: 0.4 },
    { model: "GLM 5.3", provider: "Ollama Cloud", median: 108, cost: 12.6 },
    { model: "DeepSeek V4 Pro 0813", provider: "Ollama Cloud", median: 102, cost: 0 },
  ]

  test("lays out speed and whole-dollar cost at 37 columns", () => {
    expect(entryLines(entries, 37)).toEqual([
      "DeepSeek V4.1 Flash · Ollam…  133  <1",
      "GLM 5.3 · Ollama Cloud        108  13",
      "DeepSeek V4 Pro 0813 · Olla…  102   -",
    ])
  })

  test("an amount over three digits stays inside the width", () => {
    const [line] = entryLines([{ ...entries[0], cost: 12345 }], 37)
    expect(line).toHaveLength(37)
    expect(line.endsWith("133 12345")).toBe(true)
  })

  test("rounds speeds to integers", () => {
    const lines = entryLines(
      [
        { model: "Alpha", provider: "Provider", median: 133.7, cost: null },
        { model: "Beta", provider: "Provider", median: 102.4, cost: null },
      ],
      37,
    )

    expect(lines[0].endsWith("134   -")).toBe(true)
    expect(lines[1].endsWith("102   -")).toBe(true)
    expect(lines.some((line) => line.includes("."))).toBe(false)
  })

  test("omits the provider label when no usable space remains", () => {
    const model = "x".repeat(29)
    const lines = entryLines([{ model, provider: "Ollama Cloud", median: 7, cost: null }], 37)

    expect(lines).toHaveLength(1)
    expect(lines[0]).not.toContain(" · ")
    expect(lines[0].startsWith(model)).toBe(true)
    expect(lines[0]).toHaveLength(37)
    expect(lines[0].endsWith("7   -")).toBe(true)
  })

  test("distinguishes identical truncated labels", () => {
    const lines = entryLines(
      [
        { model: "ModelOneAA", provider: "Ollama Cloud", median: 100, cost: null },
        { model: "ModelTwoBB", provider: "Ollama Cloud", median: 100, cost: null },
      ],
      31,
    )

    expect(lines).toHaveLength(2)
    expect(lines[0]).toContain(" · Ollama C…")
    expect(lines[1]).toContain(" · Ollama …")
    expect(lines[0].endsWith("100   -")).toBe(true)
    expect(lines[1].endsWith("100   -")).toBe(true)
    expect(lines[0]).not.toBe(lines[1])
  })

  test("wraps exceptionally long model names instead of truncating", () => {
    const model = "DeepSeek V4.1 Flash Ultra Long Model Name XX Tok"
    expect(model).toHaveLength(48)
    const lines = entryLines([{ model, provider: "Ollama Cloud", median: 7, cost: null }], 20)

    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(20)
    expect(lines.some((line) => line.includes(" · "))).toBe(false)

    const last = lines[lines.length - 1]
    expect(last).toHaveLength(20)
    expect(last.endsWith("7   -")).toBe(true)

    const recovered = [...lines.slice(0, -1), last.slice(0, -"7   -".length).trimEnd()]
      .join(" ")
      .replace(/\s+/g, " ")
      .trim()
    expect(recovered).toBe(model)
  })
})

describe("state messages", () => {
  test("the empty message stays compact", () => {
    expect(NO_QUALIFYING_MESSAGE.length).toBeLessThanOrEqual(37)
  })
})
