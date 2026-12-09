import { expect, test } from "bun:test"
import plugin from "../src/server"

test("registers one advertised skill that explains cost and points at provider config", async () => {
  const added: Array<Record<string, unknown>> = []
  await plugin.setup({
    skill: {
      transform: async (edit: (editor: { add: (skill: Record<string, unknown>) => void }) => void) =>
        edit({ add: (skill) => added.push(skill) }),
    },
  } as never)

  expect(plugin.id).toBe("tokscope")
  expect(added).toHaveLength(1)
  const [skill] = added
  expect(skill.id).toBe("tokscope-costs")
  expect(skill.description).toBeString()
  expect(skill.autoinvoke).toBeUndefined()
  expect(skill.path as string).toEndWith("tokscope-costs.md")
  for (const text of ["records on each request", "`cost`", "`providers`", "opencode.ai/docs/providers", "not an invoice"]) {
    expect(skill.content as string).toContain(text)
  }
})
