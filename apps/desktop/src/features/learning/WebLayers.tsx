import { useState } from 'react';

export function FileExtensions({fa}: {fa: boolean}) {
  const [visible, setVisible] = useState(false);
  const [selected, select] = useState<'html' | 'text' | null>(null);
  return <section className="vh-lesson-example" aria-label={fa ? 'تمرین پسوند فایل' : 'File extension exercise'}>
    <p>{fa ? 'ابتدا تیک «پسوندها را نشان بده» را بزن. سپس روی نام فایلی که به html ختم می‌شود بزن و توضیح پایین را بخوان.' : 'Check “Show extensions”, then select the file ending in html and read the explanation.'}</p>
    <label className="flex gap-2"><input type="checkbox" checked={visible} onChange={event => { setVisible(event.target.checked); select(null); }} />
      {fa ? 'پسوندها را نشان بده' : 'Show extensions'}
    </label>
    <div className="my-3 flex flex-wrap gap-2" dir="ltr">
      <button type="button" className="vh-button vh-button-secondary" onClick={() => select('html')}>{visible ? 'index.html' : 'index'}</button>
      <button type="button" className="vh-button vh-button-secondary" onClick={() => select('text')}>{visible ? 'index.html.txt' : 'index.html'}</button>
    </div>
    <p role="status">{selected === 'html'
      ? fa ? 'این فایل صفحهٔ وب است. نام کامل آن index.html است.' : 'This is the web page. Its full name is index.html.'
      : selected === 'text'
        ? fa ? 'این فایل متنی است. آخرین پسوند آن txt است.' : 'This is a text file. Its final extension is txt.'
        : fa ? 'فایلی را که واقعاً صفحهٔ وب است انتخاب کن.' : 'Choose the actual web page.'}</p>
  </section>;
}

export function WebLayers({fa}: {fa: boolean}) {
  const [showButton, setShowButton] = useState(true);
  const [style, setStyle] = useState(false);
  const [behavior, setBehavior] = useState(false);
  const [count, setCount] = useState(0);
  const [taskName, setTaskName] = useState('');
  const reset = () => {
    setShowButton(true);
    setStyle(false);
    setBehavior(false);
    setCount(0);
    setTaskName('');
  };

  return <section className="vh-lesson-example" aria-label={fa ? 'تمرین اجزای وب' : 'Web layers exercise'}>
    <p>{fa ? 'اول «افزودن» را بزن و عدد را ببین. بعد JavaScript را روشن کن و دوباره بزن؛ حالا عدد زیاد می‌شود. با تیک CSS ظاهر را عوض کن و با تیک HTML دکمه را پنهان کن.' : 'Select Add, then enable JavaScript and select Add again. Toggle CSS to change the appearance and HTML to hide the button.'}</p>
    <fieldset className="space-y-2">
      <legend>{fa ? 'ساختار، ظاهر و رفتار را جداگانه تغییر بده' : 'Change structure, styling, and behavior independently'}</legend>
      <label className="flex gap-2"><input type="checkbox" checked={showButton} onChange={event => setShowButton(event.target.checked)} />
        {fa ? 'دکمه در HTML' : 'Button in HTML'}
      </label>
      <label className="flex gap-2"><input type="checkbox" checked={style} onChange={event => setStyle(event.target.checked)} /> CSS</label>
      <label className="flex gap-2"><input type="checkbox" checked={behavior} onChange={event => setBehavior(event.target.checked)} /> JavaScript</label>
    </fieldset>
    <div className={style ? 'my-3 rounded-xl border border-primary bg-surface-alt p-4' : 'my-3 p-4'}>
      <label className="mb-3 block">
        {fa ? 'نام کار' : 'Task name'}
        <input type="text" value={taskName} onChange={event => setTaskName(event.target.value)} className={style ? 'vh-input ms-2' : 'ms-2 border px-2'} />
      </label>
      {showButton && <button type="button" className={style ? 'vh-button vh-button-primary' : 'border px-2'} onClick={() => { if (behavior) setCount(count + 1); }}>{fa ? 'افزودن' : 'Add'}</button>}
      <output className="ms-3" aria-live="polite">{fa ? 'تعداد' : 'Count'} {count}</output>
    </div>
    <button type="button" className="vh-link" onClick={reset}>{fa ? 'بازنشانی نمونه' : 'Reset example'}</button>
  </section>;
}
