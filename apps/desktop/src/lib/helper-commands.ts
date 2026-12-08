// Commands are shown on their own tool's guide, not in the inventory list.
export const helperCommands: Record<string, { command: string; inClaude?: boolean }> = {
  playwright: { command: 'npm i -D @playwright/test' },
  repowise: { command: 'uv tool install repowise' },
  hindsight: { command: 'npx @vectorize-io/hindsight-coding-agents install codex' },
  'dsh-workspace-hygiene': { command: 'dsh plugin --profile desktop add github:taoshi1999/dsh-workspace-hygiene' },
  ponytail: { command: 'npx skills add DietrichGebert/ponytail --skill ponytail' },
  'ui-ux-pro-max': { command: 'npx skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max' },
  unslop: { command: 'npx skills add theclaymethod/unslop --skill unslop' },
  stageshow: { command: 'npx skills add benjitaylor/skills --skill stageshow' },
  superpowers: { command: '/plugin install superpowers@claude-plugins-official', inClaude: true },
  'spec-kit': { command: 'uv tool install specify-cli --from git+https://github.com/github/spec-kit.git' },
};
