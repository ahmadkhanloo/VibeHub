import course from '../../../../content/learning/course.json';
export const curriculumLevels = [
  { id: 'beginner', lessons: ['vibe-intro', 'agent-model-basics', 'files-and-projects', 'desktop-agent-basics', 'first-project', 'prompt-basics', 'design-basics', 'debugging-with-agent'] },
  { id: 'intermediate', lessons: ['project-brief', 'programming-basics', 'web-building-blocks', 'cli-basics', 'data-storage', 'testing-basics', 'git-first-commit', 'git-agent-github', 'safe-agent-use', 'code-review'] },
  { id: 'advanced', lessons: ['model-cost-context', 'external-model-api', 'skill-basics', 'clean-code', 'config-deploy', 'release-basics'] },
];

export const curriculum = curriculumLevels.flatMap(level => level.lessons);

export const persianLevels = course.levels.map(level=>({id:level.id,lessons:level.lessons.map(l=>l.id)}));
export const persianPath = persianLevels.flatMap(level => level.lessons);
