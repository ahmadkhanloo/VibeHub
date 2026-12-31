// Commands and sources are taken from the linked maintainers' installation guides.
export const helperInstall: Record<string, { source: string; command?: string; project?: boolean; hostCommand?: string }> = {
  'cinematic-scroll-websites': { source: 'https://github.com/Motionsites-AI/cinematic-scroll', command: 'npx skills add Motionsites-AI/cinematic-scroll --skill cinematic-scroll-websites -g' },
  'design-taste-frontend': { source: 'https://github.com/Leonxlnx/taste-skill', command: 'npx skills add https://github.com/Leonxlnx/taste-skill --skill "design-taste-frontend"' },
  impeccable: { source: 'https://github.com/pbakaus/impeccable', command: 'npx impeccable install', project: true },
  'no-slop-ui': { source: 'https://github.com/LeoStehlik/no-slop-ui', command: 'npx skills@1.10.1 add https://github.com/LeoStehlik/no-slop-ui --skill no-slop-ui', project: true },
  affectui: { source: 'https://github.com/flohoeller/affectui' },
  playwright: { source: 'https://playwright.dev/docs/intro', command: 'npm init playwright@latest', project: true },
  tastelab: { source: 'https://github.com/PostHog/tastelab' },
  repowise: { source: 'https://github.com/repowise-dev/repowise', command: 'python -m pip install repowise' },
  hindsight: { source: 'https://github.com/vectorize-io/hindsight/blob/main/hindsight-docs/docs-integrations/coding-agents.md', command: 'npx @vectorize-io/hindsight-coding-agents install all' },
  ponytail: { source: 'https://github.com/DietrichGebert/ponytail', command: 'codex plugin marketplace add DietrichGebert/ponytail; if ($?) { codex plugin add ponytail@ponytail }' },
  'ui-ux-pro-max': { source: 'https://github.com/nextlevelbuilder/ui-ux-pro-max-skill', command: 'npm install -g ui-ux-pro-max-cli; if ($?) { uipro init --ai universal --global }' },
  unslop: { source: 'https://github.com/theclaymethod/unslop', command: 'npx skills add theclaymethod/unslop -g' },
  stageshow: { source: 'https://github.com/benjitaylor/skills/tree/main/stageshow', command: 'npx skills add benjitaylor/skills --skill stageshow -g' },
  superpowers: { source: 'https://github.com/obra/superpowers#installation', hostCommand: '/plugins' },
  'spec-kit': { source: 'https://github.com/github/spec-kit#get-started', command: 'uv tool install specify-cli' },
  'dsh-workspace-hygiene': { source: 'https://github.com/taoshi1999/dsh-workspace-hygiene#install-or-update', command: 'dsh plugin --profile web add github:taoshi1999/dsh-workspace-hygiene'  },
  'dsh-deepseek-web-login': { source: 'https://github.com/cv-superding/dsh-deepseek-web-login', command: 'dsh plugin --profile desktop add github:cv-superding/dsh-deepseek-web-login' },
  'dsh-context': { source: 'https://github.com/bowenliang123/dsh-context', command: 'dsh plugin --profile web add dsh-context' },
  'dsh-squeeze': { source: 'https://github.com/q8atnight/dsh-squeeze#install', hostCommand: 'Install the bundle https://github.com/q8atnight/dsh-squeeze/releases/download/v2.1.0/dsh-squeeze-2.1.0.tgz with the plugin manager.' },
  'dsh-playwright': { source: 'https://github.com/akash-digitavision/dsh-playwright#install', command: 'dsh plugin --profile web add github:akash-digitavision/dsh-playwright' },
  'dsh-subagent-model-router': { source: 'https://github.com/pumbleblock/dsh-subagent-model-router#install', command: 'dsh plugin --profile web add github:pumbleblock/dsh-subagent-model-router' },
  'dsh-our-free-model': { source: 'https://github.com/Ebony-Vinyl/dsh-our-free-model', command: 'dsh plugin --profile web add @ebony-vinyl/dsh-our-free-model' },
  github: { source: 'https://github.com/openai/plugins/blob/main/plugins/github/README.md', hostCommand: '/plugins' },
  figma: { source: 'https://github.com/openai/plugins/blob/main/plugins/figma/README.md', hostCommand: '/plugins' },
  'openai-developers': { source: 'https://developers.openai.com/learn/developers-codex-plugin', hostCommand: '/plugins' },
  'emil-skills': { source: 'https://github.com/emilkowalski/skills#install', command: 'npx skills@latest add emilkowalski/skills -g' },
  'ui-research': { source: 'https://aiforui.dev/skills/ui-research', command: 'npx skills@latest add emilkowalski/skills --skill ui-research' },
};

for (const id of ['frontend-design', 'webapp-testing', 'pdf', 'docx', 'xlsx', 'pptx', 'skill-creator']) {
  helperInstall[id] = { source: `https://github.com/anthropics/skills/tree/main/skills/${id}`, command: `npx skills add anthropics/skills --skill ${id} -g` };
}
