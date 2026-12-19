export const curriculumLevels = [
  { id: 'beginner', lessons: ['vibe-intro', 'agent-model-basics', 'files-and-projects', 'desktop-agent-basics', 'first-project', 'prompt-basics', 'design-basics', 'debugging-with-agent'] },
  { id: 'intermediate', lessons: ['project-brief', 'programming-basics', 'web-building-blocks', 'cli-basics', 'data-storage', 'testing-basics', 'git-first-commit', 'git-agent-github', 'safe-agent-use', 'code-review'] },
  { id: 'advanced', lessons: ['model-cost-context', 'external-model-api', 'skill-basics', 'clean-code', 'config-deploy', 'release-basics'] },
];

export const curriculum = curriculumLevels.flatMap(level => level.lessons);

export const persianLevels = [
  { id: 'intro', lessons: ['vibe-intro', 'agent-model-basics', 'files-and-projects'] },
  { id: 'beginner', lessons: ['desktop-agent-basics', 'cards-session-1', 'first-project', 'design-basics', 'cards-session-2'] },
  { id: 'tools', lessons: ['cli-basics', 'git-first-commit', 'cards-session-3'] },
  { id: 'intermediate', lessons: ['programming-basics', 'testing-basics', 'cards-session-4', 'python-project-layout', 'clean-code'] },
  { id: 'agent', lessons: ['git-agent-github', 'cards-session-5', 'skill-basics', 'external-model-api'] },
  { id: 'advanced', lessons: ['config-deploy', 'release-basics', 'cards-session-6'] },
];

export const persianPath = persianLevels.flatMap(level => level.lessons);
