import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const run = (command, args) => execFileSync(command, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
try {
  run('git', ['fetch', 'origin', '--tags']);
  const head = run('git', ['rev-parse', 'HEAD']);
  const main = run('git', ['rev-parse', 'origin/main']);
  const branch = run('git', ['branch', '--show-current']) || '(detached)';
  const version = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version;
  const releases = JSON.parse(run('gh', ['release', 'list', '--limit', '100', '--json', 'tagName,publishedAt,isDraft,isPrerelease']));
  const release = releases.filter(item => !item.isDraft && item.publishedAt).sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
  if (!release) throw new Error('No published release returned by GitHub');
  const tagCommit = run('git', ['rev-parse', `${release.tagName}^{commit}`]);
  const ancestor = (a, b) => spawnSync('git', ['merge-base', '--is-ancestor', a, b]).status === 0;
  console.log(`Checkout: ${branch} ${head} (package ${version})`);
  console.log(`origin/main: ${main}`);
  console.log(`Newest published release: ${release.tagName}${release.isPrerelease ? ' (prerelease)' : ''} ${tagCommit} (${release.publishedAt})`);
  const current = ancestor(main, head) && ancestor(tagCommit, head);
  console.log(current ? 'Baseline: checkout contains origin/main and the newest release.' : 'Baseline: checkout does not contain origin/main and the newest release; choose a current base before implementing.');
  if (!current) process.exitCode = 1;
} catch (error) {
  console.error(`Baseline unverified: ${error.message}`);
  process.exitCode = 1;
}
