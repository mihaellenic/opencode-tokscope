import { expect, test } from "bun:test"
import { COST_SKILL_HINT, COST_SKILL_ID, costSkillMissing } from "../src/skill"
import plugin from "../src/server"

test("the page looks for the very id the server part registers", async () => {
  const added: Array<{ id: string }> = []
  await plugin.setup({
    skill: { transform: async (edit: (editor: { add: (skill: { id: string }) => void }) => void) => edit({ add: (skill) => added.push(skill) }) },
  } as never)
  expect(added.map((skill) => skill.id)).toEqual([COST_SKILL_ID])
})

test("only a listed set of skills without ours counts as missing", () => {
  expect(costSkillMissing(undefined)).toBe(false) // not listed yet
  expect(costSkillMissing([])).toBe(true)
  expect(costSkillMissing([{ id: "pdf" }, { id: "docx" }])).toBe(true)
  expect(costSkillMissing([{ id: "pdf" }, { id: COST_SKILL_ID }])).toBe(false)
})

test("the hint names the action and where the steps are", () => {
  expect(COST_SKILL_HINT).toContain("update, remove, then add")
  expect(COST_SKILL_HINT).toContain("Upgrading from 1.0")
  expect(COST_SKILL_HINT).not.toContain("\n")
})
