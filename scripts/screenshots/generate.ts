// Documentation-only terminal mockups. No OpenCode client, configuration, or history.
//
// Every Tokscope-owned line below comes from the same layout functions the plugin renders with
// (tableLines, detailContent, axisLine, headingLine, entryLines), fed synthetic requests. Only the
// surrounding host chrome and the session text are invented.
import { mkdir } from "node:fs/promises"
import { rangeStartMs } from "../../src/filters"
import { formatDayLabel } from "../../src/format"
import type { RequestFact, Sample } from "../../src/metric"
import { axisLine, barChar, PLOT_ROWS } from "../../src/page/chart"
import { HELP_LINE } from "../../src/page/help"
import { rangeLabel, scopeLabel } from "../../src/page/header"
import { detailContent, tableLines } from "../../src/page/layout"
import { entryLines, headingLine } from "../../src/sidebar/layout"
import { widgetRows } from "../../src/sidebar/rank"
import { barLevels, dailySeries, modelRows } from "../../src/stats"

process.env.TZ = "UTC"
const now = Date.UTC(2026, 9, 25, 18)
const COLUMN = 9
const base = "#0a0a0a"
const muted = "#858585"
const foreground = "#eeeeee"
const accent = "#9bc5a5"

/** Synthetic list prices in USD per million tokens: fresh input, cache read, output. */
type Price = readonly [input: number, cacheRead: number, output: number]
interface Model {
  providerID: string
  modelID: string
  name: string
  rate: number
  calls: number
  /** Absent means no cost is recorded: a free model or a subscription login. */
  price?: Price
  reasoning?: boolean
}
const models: Model[] = [
  { providerID: "demo-cloud", modelID: "deepseek", name: "DeepSeek 4.1 Flash", rate: 142, calls: 2460, price: [0.14, 0.014, 0.28] },
  { providerID: "demo-cloud", modelID: "glm-flash", name: "GLM 5.3 Flash", rate: 119, calls: 1380, price: [0.1, 0.01, 0.4], reasoning: true },
  { providerID: "demo-cloud", modelID: "deepseek-pro", name: "DeepSeek V4 Pro", rate: 107, calls: 2100, price: [6, 0.6, 24], reasoning: true },
  { providerID: "demo-cloud", modelID: "glm", name: "GLM 5.3", rate: 90, calls: 290, price: [0.6, 0.11, 2.2], reasoning: true },
  { providerID: "demo-local", modelID: "deepseek", name: "DeepSeek 4.1 Flash", rate: 73, calls: 690, price: [0.14, 0.014, 0.28] },
  { providerID: "demo-cloud", modelID: "kimi", name: "Kimi K3", rate: 65, calls: 330, price: [0.6, 0.1, 2.5] },
  { providerID: "demo-local", modelID: "nemotron", name: "Nemotron 3.5 Super", rate: 59, calls: 150 },
  { providerID: "demo-cloud", modelID: "minimax", name: "MiniMax M3.1 Flash", rate: 51, calls: 510, price: [0.3, 0.03, 1.2] },
  { providerID: "demo-local", modelID: "glm", name: "GLM 5.3", rate: 44, calls: 270, price: [0.25, 0.03, 0.9], reasoning: true },
  { providerID: "openai", modelID: "gpt", name: "GPT 6.1 Sol", rate: 36, calls: 1170, reasoning: true },
  { providerID: "openai", modelID: "gpt-luna", name: "GPT 6 Luna", rate: 29, calls: 810 },
  { providerID: "demo-local", modelID: "deepseek-pro", name: "DeepSeek V4 Pro", rate: 24, calls: 90, price: [1.74, 0.145, 3.48], reasoning: true },
]
const providerName = (id: string) => id === "demo-cloud" ? "Ollama Cloud" : id === "openai" ? "OpenAI" : "OpenRouter"
const modelName = (providerID: string, modelID: string) =>
  models.find((model) => model.providerID === providerID && model.modelID === modelID)!.name

// The trend row has visible gaps: days with no measured calls.
const GAP_DAYS = new Set([6, 7, 16, 17, 18])
const trendDays = Array.from({ length: 30 }, (_, day) => day).filter((day) => !GAP_DAYS.has(day))
const requests: RequestFact[] = []
const samples: Sample[] = []
for (const model of models) {
  const trending = model.providerID === "demo-cloud" && model.modelID === "glm"
  for (let call = 0; call < model.calls; call++) {
    const day = trending ? trendDays[call % trendDays.length] : call % 30
    const completedAt = Date.UTC(2026, 8, 26 + day, trending ? 4 + call % 14 : 12)
    const rate = Math.max(8, model.rate + (trending ? ((call * 41) % 171 - 85) * 0.5 : (call % 30 - 14) * 0.8) + ((call % 3) - 1) * 3)
    const input = 400 + (call * 37) % 600
    const cacheRead = 14_000 + (call * 911) % 9_000
    const cacheWrite = call % 9 === 0 ? 1_200 : 0
    const output = 180 + (call * 53) % 420
    const reasoning = model.reasoning ? 120 + (call * 29) % 380 : 0
    const [inputPrice, cachePrice, outputPrice] = model.price ?? [0, 0, 0]
    requests.push({
      providerID: model.providerID, modelID: model.modelID, variant: "high", at: completedAt,
      tokens: { input, output, reasoning, cacheRead, cacheWrite },
      durationMs: (output + reasoning) / rate * 1000,
      cost: (input * inputPrice + cacheWrite * inputPrice + cacheRead * cachePrice + (output + reasoning) * outputPrice) / 1e6,
    })
    samples.push({ providerID: model.providerID, modelID: model.modelID, variant: "high", completedAt, rate })
  }
}

type Segment = { text: string; color?: string; bold?: boolean; background?: string; block?: boolean }
type Line = Segment[]
const line = (text = "", color = muted, bold = false): Line => [{ text, color, bold }]
// Solid block runs are painted as filled cells; browser glyphs leave seams between them.
const withBlocks = (text: string, color: string, bold = false): Line =>
  text.split(/(█+)/).filter((part) => part !== "").map((part) => ({ text: part, color, bold, block: part[0] === "█" }))

// ---- Full page: the same sections, order, and spacing as src/page/tokscope.tsx.
const TERMINAL_COLUMNS = 110
// The page keeps a one-cell gutter on each side plus the scrollbar cell (see TokscopePage).
const PAGE_WIDTH = TERMINAL_COLUMNS - 3
const rows = modelRows(requests, samples)
const selected = rows.find((row) => row.providerID === "demo-cloud" && row.modelID === "glm")!
const labels = (row: typeof selected) => ({ name: modelName(row.providerID, row.modelID), provider: providerName(row.providerID) })
const table = tableLines(rows, labels, selected.key, PAGE_WIDTH)
const detail = detailContent(selected, labels(selected), PAGE_WIDTH)
const series = dailySeries(samples, selected.key, rangeStartMs("last30", now), now)
const selectedDay = series.findLastIndex((point) => point.calls > 0)
const levels = barLevels(series, PLOT_ROWS)
const point = series[selectedDay]
const overview: Line[] = [
  [{ text: "Tokscope", color: foreground, bold: true }, { text: ` · ${scopeLabel("all")} (s) · ${rangeLabel("last30")} (t)`, color: muted }],
  line(),
  withBlocks(table.header, muted, true),
  ...table.lines.map((text, index) => rows[index].key === selected.key
    ? withBlocks(text, foreground, true)
    : withBlocks(text, muted)),
  line(),
  ...detail.lines.map((text, index) => detail.reuseBar?.lineIndex === index
    ? [
        { text: detail.reuseBar.label, color: foreground },
        { text: detail.reuseBar.filled, color: foreground, block: true },
        { text: detail.reuseBar.empty, color: muted },
      ]
    : line(text, foreground)),
  line(),
  line("Speed by day · tok/s", muted, true),
  ...Array.from({ length: PLOT_ROWS }, (_, index): Line =>
    levels.map((level, day) => ({
      text: barChar(level, PLOT_ROWS - 1 - index, PLOT_ROWS) + " ",
      color: day === selectedDay ? foreground : muted,
    }))),
  line(axisLine(series, selectedDay)),
  line(`${formatDayLabel(point.date)} · ${point.median!.toFixed(1)} tok/s`, foreground),
  line(),
  line(HELP_LINE),
]

// ---- Session with the sidebar widget: the host chrome is invented, the widget is not.
const SIDEBAR_WIDTH = 41
const left = [
  line("Add retry handling to the demo API client", foreground, true),
  line("launchpad · synthetic session"), line(),
  line("Make transient failures retry safely, with a bounded backoff.", foreground), line(),
  line("Build", accent),
  line("Added bounded retries for transient responses and timeouts.", foreground),
  line("Non-retryable errors still fail immediately.", foreground), line(),
  line("  ✓ src/client.ts       retry policy and backoff"),
  line("  ✓ test/client.test.ts failure and recovery cases"), line(),
  line("$ bun test", accent), line("  18 pass · 0 fail"),
]
left.unshift(line())
while (left.length < 22) left.push(line())
left.push(line("Ask a follow-up…"), line("Build · GLM 5.3 · Ollama Cloud", accent), line(), line())
const heading = headingLine(SIDEBAR_WIDTH)[0]
const widget = widgetRows(samples, requests, now).map((row) => ({
  model: modelName(row.providerID, row.modelID), provider: providerName(row.providerID), median: row.median, cost: row.cost,
}))
const right = [
  line(),
  line("Retry handling", foreground, true),
  line(),
  line("Context", foreground, true), line("12,840 tokens"), line("10% used"), line("$0.31 spent"),
  line(),
  [{ text: heading.slice(0, "TokScope".length), color: foreground, bold: true }, { text: heading.slice("TokScope".length) }],
  ...entryLines(widget, SIDEBAR_WIDTH).map((text) => line(text)),
]
while (right.length < left.length) right.push(line())
const length = (content: Line) => content.reduce((sum, span) => sum + span.text.length, 0)
const sidebar = left.map((content, index): Line => [
  { text: "  " }, ...content,
  { text: " ".repeat(103 - length(content)) },
  { text: "  ", background: "#1b1f26" },
  ...right[index].map((span) => ({ ...span, background: "#1b1f26" })),
  { text: " ".repeat(SIDEBAR_WIDTH + 2 - length(right[index])), background: "#1b1f26" },
])

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;")
function html(lines: Line[], title: string, caption: string, plain = false, columns = 150) {
  const lineHeight = plain ? 21 : 20
  // Browser font glyph metrics leave seams between terminal block characters.
  // Paint their exact cell coverage instead, preserving barChar's fractional tops.
  const renderText = (text: string) => {
    const level = "▁▂▃▄▅▆▇█".indexOf(text[0]) + 1
    return text.length === 2 && level > 0 && text[1] === " "
      ? `<b class="bar" style="height:${level / 8 * lineHeight}px"></b>`
      : escape(text)
  }
  const content = lines.map((spans) => `<div class="line">${spans.map((span) =>
    `<span style="width:${span.text.length * COLUMN}px;color:${span.color ?? muted};background:${span.block ? "currentColor" : span.background ?? base};font-weight:${span.bold ? 700 : 400}">${span.block ? "" : renderText(span.text)}</span>`,
  ).join("")}</div>`).join("")
  // Exact pixel size of the laid-out page; render.sh reads it back from the meta tag below.
  const size = plain
    ? [columns * COLUMN, 18 + lines.length * lineHeight + 22 + 18 + 14]
    : [columns * COLUMN + 64, 24 + 1 + 42 + lines.length * lineHeight + 1 + 16 + 18 + 24]
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport-size" content="${size.join("x")}"><title>${escape(title)}</title><style>
  *{box-sizing:border-box}body{margin:0;width:${columns * COLUMN + 64}px;padding:24px 32px;background:#222830;color:${foreground}}
  main{overflow:hidden;border:1px solid #39414d;border-radius:10px;background:${base};box-shadow:0 12px 28px #0004}
  header{height:42px;display:flex;align-items:center;padding:0 18px;gap:8px;background:#1e232b;border-bottom:1px solid #303744;color:#b5bdca;font:13px Menlo,monospace}
  i{width:9px;height:9px;border-radius:50%;background:#657080}header strong{margin-left:12px;font-weight:400}
  .terminal{padding:0}.line{height:${lineHeight}px;white-space:pre;font:15px/${lineHeight}px Menlo,Consolas,monospace;letter-spacing:calc(${COLUMN}px - 1ch)}.line span{display:inline-block;height:${lineHeight}px;vertical-align:top}
  .line span{position:relative}.bar{position:absolute;bottom:0;left:0;width:9px;background:currentColor}
  footer{padding-top:16px;font:12px/18px Menlo,Consolas,monospace;color:#bac2ce}
  ${plain ? `body{width:${columns * COLUMN}px;padding:18px 9px 14px;background:${base}}main{border:0;border-radius:0;box-shadow:none}header{display:none}.terminal{padding:0}footer{padding-top:22px;color:${muted};font-size:11px}` : ""}
  </style></head><body><main><header><i></i><i></i><i></i><strong>${escape(title)}</strong></header><section class="terminal">${content}</section></main><footer>${escape(caption)}</footer></body></html>`
}
const output = new URL("../../docs/images/", import.meta.url)
await mkdir(output, { recursive: true })
await Bun.write(new URL("tokscope-overview.html", output), html(overview, "OpenCode / Tokscope", "Illustrative mockup · Synthetic data, rendered by Tokscope's own layout code · Not a live capture or benchmark", true, TERMINAL_COLUMNS))
await Bun.write(new URL("tokscope-sidebar.html", output), html(sidebar, "OpenCode / launchpad", "Illustrative mockup · Synthetic data · Tokscope widget in a mocked host session; not a live capture"))
console.log("Generated overview and sidebar HTML mockups in docs/images/.")
