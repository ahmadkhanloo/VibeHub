import {bundled} from './courseStore';
import {useCourseText} from './CourseText';

const companies = [
  ['OpenAI', 2], ['Anthropic', 3], ['Google', 4], ['DeepSeek', 5],
  ['xAI', 12], ['Meta', 13], ['Alibaba', 14], ['Moonshot AI', 15],
  ['Z.ai', 16], ['MiniMax', 17],
] as const;

const groups = [
  {heading: 6, rows: [[1,8], [2,9], [3,10], [4,11]]},
  {heading: 18, rows: [[5,19], [6,20], [7,21], [8,22]]},
  {heading: 23, rows: [[9,24], [10,25]]},
] as const;

export function IntroGuide() {
  const {pack, lang} = useCourseText();
  const msg = (key: string) => (pack.messages[key] ?? bundled.messages[key])?.[lang];
  if (!pack.messages.Intro_1) return null;
  return <div className="vh-intro-guide">
    <h2>{msg('Intro_1')}</h2>
    <div className="vh-company-list">
      {companies.map(([company, key]) => pack.messages['Intro_' + key] && <section key={company}>
        <header>
          {pack.icons[company] && <img src={pack.icons[company]} alt={company} width={32} height={32} />}
          <strong><bdi>{company}</bdi></strong>
        </header>
        <div>{msg('Intro_' + key)}</div>
      </section>)}
    </div>
    {groups.map(({heading, rows}) => pack.messages['Intro_' + heading] && <section key={heading}>
      <h2>{msg('Intro_' + heading)}</h2>
      {heading === 6 && <p>{msg('Intro_7')}</p>}
      <dl>{rows.map(([name, description]) => <div key={name}>
        <dt><bdi>{msg('ModelName_' + name)}</bdi></dt>
        <dd>{msg('Intro_' + description)}</dd>
      </div>)}</dl>
    </section>)}
  </div>;
}
