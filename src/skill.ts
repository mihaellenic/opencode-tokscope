/**
 * Id of the skill the server part registers. The page looks for it to tell whether that part loaded:
 * an install listed in `cli.json` runs the TUI part only, so the skill is missing until the entry moves.
 */
export const COST_SKILL_ID = "tokscope-costs"

export const COST_SKILL_HINT = "Cost skill not loaded · update, remove, then add the plugin again (README › Upgrading from 1.0)"

/** `undefined` means the host has not listed skills yet, which is not evidence that ours is missing. */
export function costSkillMissing(skills: readonly { id: string }[] | undefined): boolean {
  return skills !== undefined && !skills.some((skill) => skill.id === COST_SKILL_ID)
}
