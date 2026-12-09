// Server part: lets the agent explain Tokscope's cost figures. Only the description is in the model's
// context until the skill is loaded. Type-only imports keep the package free of runtime dependencies.
import { fileURLToPath } from "node:url"
import type { Plugin, Skill } from "@opencode/plugin"
import { COST_SKILL_ID } from "./skill"

const CONTENT = `Tokscope doesn't price anything; it adds up the cost OpenCode records on each request.

- Prices come from the models.dev catalog, the provider integration, or the user's OpenCode config.
- \`-\` means nothing was recorded: a free model, a subscription login, or no known price.
- To set a price, add \`cost\` to the model under \`providers\` in \`opencode.json(c)\`: https://opencode.ai/docs/providers/
- Only new requests are priced, and the figure is a list price, not an invoice.
`

export default {
  id: "tokscope",
  async setup(context) {
    await context.skill.transform((editor) => {
      editor.add({
        id: COST_SKILL_ID,
        name: "Tokscope costs",
        description: `Where Tokscope's cost figures come from. Use when asked about Tokscope costs, prices, or "-".`,
        // A flat file name, so the host does not list the bundle's neighbours as skill files.
        path: fileURLToPath(new URL("./tokscope-costs.md", import.meta.url)),
        content: CONTENT,
      } as Skill.Info)
    })
  },
} satisfies Plugin.Plugin
