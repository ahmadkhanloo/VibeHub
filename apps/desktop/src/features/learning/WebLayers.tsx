import { useState } from 'react';

export function WebLayers({fa}: {fa: boolean}) {
  const [style, setStyle] = useState(false);
  const [behavior, setBehavior] = useState(false);
  const [count, setCount] = useState(0);
  const reset = () => { setStyle(false); setBehavior(false); setCount(0); };

  return <section className="vh-lesson-example" aria-label={fa ? 'تمرین اجزای وب' : 'Web layers exercise'}>
    <fieldset className="space-y-2">
      <legend>{fa ? 'ظاهر و رفتار را جداگانه روشن کن' : 'Turn styling and behavior on independently'}</legend>
      <label className="flex gap-2"><input type="checkbox" checked={style} onChange={event => setStyle(event.target.checked)} /> CSS</label>
      <label className="flex gap-2"><input type="checkbox" checked={behavior} onChange={event => setBehavior(event.target.checked)} /> JavaScript</label>
    </fieldset>
    <div className={style ? 'my-3 rounded-xl border border-primary bg-surface-alt p-4' : 'my-3 p-4'}>
      <button type="button" className={style ? 'vh-button vh-button-primary' : 'border px-2'} onClick={() => { if (behavior) setCount(count + 1); }}>{fa ? 'افزودن' : 'Add'}</button>
      <output className="ms-3" aria-live="polite">{fa ? 'تعداد' : 'Count'} {count}</output>
    </div>
    <button type="button" className="vh-link" onClick={reset}>{fa ? 'بازنشانی نمونه' : 'Reset example'}</button>
  </section>;
}
