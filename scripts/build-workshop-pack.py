"""Build the offline starter archive from the checked-in tutorial assets."""

from pathlib import Path
from posixpath import relpath, dirname
from html import escape
from base64 import b64encode
from hashlib import sha256
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
TUTORIALS = ROOT / "apps/desktop/public/tutorials"
PROJECTS = ROOT / "content/workshop-projects"
FONTS = ROOT / "apps/desktop/src/assets/fonts"

GUIDE = """# فایل‌های شروع کارگاه

ابتدا بسته را از حالت فشرده خارج کن و index.html را باز کن. پوشهٔ assets را کنار فایل‌ها نگه دار تا وزیرمتن و ظاهر نمونه‌ها بدون اینترنت بارگذاری شوند.

- پوشهٔ 01-tasks فایل شروع درس OpenCode را دارد. پس از باز شدن، هر دو کار را جداگانه تیک بزن.
- پوشهٔ 02-calculator نمونهٔ سالم ماشین‌حساب را دارد. ۱۲ و ۳ را جمع کن و تقسیم بر صفر را امتحان کن. پیش از تغییر فایل از آن کپی بگیر. به عنوان چالش، عمل تفریق را اضافه کن.
- پوشهٔ 03-expenses نمونه‌های درس رفع خطا را دارد. برای نسخهٔ فارسی، fa2.html باگ را نشان می‌دهد و fa3.html نتیجهٔ اصلاح را. ۱۰ و ۲۰ را در هر دو امتحان کن.
- پوشهٔ projects همهٔ ۱۸ پروژهٔ مسیر را دارد. از README هر پروژه شروع کن و با دادهٔ فرضی تمرین کن.
- 00-start صفحهٔ شروع، 01-interface نمای رابط و 02-behaviour نخستین رفتار قابل آزمون را دارد. 03-complete هدف کامل است. broken و solution را برای تمرین عیب‌یابی مقایسه کن.

برای باز کردن فایل‌های بسته و تکرار تمرین‌های دستی اینترنت لازم نیست. ارسال درخواست جدید به مدل آنلاین به اتصال و حساب مناسب نیاز دارد.
"""

LEGACY_PROJECTS = {
    "tasks": ("فهرست کارها", "01-tasks/index.html", "در تمرین ۳۰ دقیقه‌ای، از دو کار یکی را تیک بزن. شمارنده باید ۱ کار باقی‌مانده نشان دهد."),
    "calculator": ("ماشین‌حساب", "02-calculator/index.html", "۱۲ و ۳ را جمع کن و تقسیم بر صفر را امتحان کن."),
    "expenses": ("هزینه‌ها", "03-expenses/fa3.html", "در تمرین ۴۵ دقیقه‌ای، فایل استخراج‌شده را مستقیم باز کن. هزینهٔ ۱۰ و ۲۰ را وارد و صفحه را بازخوانی کن. جمع باید ۳۰ بماند. پیش‌نمایش داخل وایب‌هاب فقط در همان نشست داده را نگه می‌دارد."),
}

FAULTS = {
    "spreadsheet": ("values.reduce((a,b)=>a+b,0)", "values.length"),
    "rename-preview": ("name.toLowerCase()", "name"),
    "csv-json": ("[field,row[i]]", "[field,row[0]]"),
    "contacts": ("matches.map(", "matches.slice(0, 1).map("),
    "behavior-task": ("cue === undefined ? null", "cue === undefined ? 0"),
    "independent-project": ("data.get('run')].join", "data.get('goal')].join"),
    "study-planner": ("start < item.end", "start <= item.end"),
    "quiz": ("answers.get(name) === correct", "answers.get(name) !== correct"),
    "invoice": ("Number(quantity) * Number(price)", "Number(quantity) + Number(price)"),
    "calculator": ("first + second", "first - second"),
    "tasks": ('<input type="checkbox"> ساخت', '<input type="checkbox" disabled> ساخت'),
    "resume": ("max-width:39rem", "width:900px"),
    "habits": ("if (!days.includes(today)) days.push(today);", "days.push(today);"),
    "memory": ("previous.value === value", "previous.value !== value"),
    "reaction": ("'زود بود. دوباره شروع کن.'", "'0 میلی‌ثانیه'"),
    "flashcards": ("answer.hidden = true;", "answer.hidden = false;"),
    "research-form": ("JSON.stringify({study})", "JSON.stringify({study, participant: 'DEMO-1'})"),
}

EARLY_BEHAVIOR = {
    "tasks": ("کار اول را تیک بزن.", '<label><input type="checkbox"> مرور تمرین</label>', ""),
    "calculator": ("دو مقدار ثابت را جمع کن.", "", "out.textContent = 12 + 3;"),
    "expenses": ("جمع یک هزینهٔ نمونه را ببین.", "", "out.textContent = 10;"),
    "study-planner": ("بازهٔ نمونه را ثبت کن.", "", "out.textContent = 'مطالعه · 10:00 تا 11:00';"),
    "habits": ("وضعیت امروز را ثبت کن.", "", "out.textContent = 'امروز ثبت شد.';"),
    "memory": ("یک کارت را برگردان.", "", "out.textContent = 'ماه';"),
    "reaction": ("صبر کن تا علامت نمایش داده شود.", "", "out.textContent = 'صبر کن…'; setTimeout(() => { out.textContent = 'حالا کلیک کن.'; }, 800);"),
    "resume": ("بخش مهارت‌ها را باز کن.", "<details><summary>مهارت‌ها</summary><p>طراحی فرم</p></details>", ""),
    "flashcards": ("پاسخ کارت اول را آشکار کن.", "<p>پسوند صفحهٔ وب چیست؟</p>", "out.textContent = 'html';"),
    "quiz": ("یک پاسخ را بررسی کن.", '<label>۲ + ۳ <input id="value" type="number"></label>', "out.textContent = document.querySelector('#value').value === '5' ? 'درست' : 'دوباره امتحان کن';"),
    "research-form": ("خروجی پاسخ ساختگی را بساز.", "", "out.textContent = JSON.stringify({study:'under-30'});"),
    "spreadsheet": ("جمع دو ردیف ثابت را ببین.", "", "out.textContent = [10,20].reduce((a,b) => a+b, 0);"),
    "rename-preview": ("پیشنهاد نام جدید را ببین.", '<label>نام <input id="value" value="report.txt"></label>', "out.textContent = 'تمرین-' + document.querySelector('#value').value;"),
    "csv-json": ("یک ردیف نمونه را تبدیل کن.", "", "const [item,count] = 'کتاب,2'.split(','); out.textContent = JSON.stringify({item,count});"),
    "invoice": ("جمع یک ردیف از فاکتور را ببین.", "", "out.textContent = 3 * 100 + ' تومان';"),
    "contacts": ("نتیجهٔ جست‌وجوی یک رکورد را ببین.", '<label>نام <input id="value" value="سارا"></label>', "out.textContent = 'سارا'.includes(document.querySelector('#value').value) ? 'سارا · DEMO-1' : 'پیدا نشد';"),
    "behavior-task": ("یک پاسخ زودهنگام را به رکورد تبدیل کن.", "", "out.textContent = JSON.stringify({trial:1,early:true,ms:null});"),
    "independent-project": ("فقط هدف را به برگه اضافه کن.", '<label>هدف <input id="value" required></label>', "out.textContent = 'هدف: ' + document.querySelector('#value').value.trim();"),
}

def build_behavior_stage(shell, slug):
    instructions, controls, action = EARLY_BEHAVIOR[slug]
    contents = f"<p>{instructions}</p>{controls}"
    if action:
        contents += (
            '<button type="button">امتحان کن</button><output aria-live="polite"></output>'
            "<script>const out = document.querySelector('output'); "
            f"document.querySelector('button').onclick = () => {{ {action} }};</script>"
        )
    return shell.replace("</main>", contents + "</main>").encode()

def add_stages(files, slug, title, complete, fixture=None):
    base = f"projects/{slug}/"
    text = complete.decode("utf-8-sig")
    shell = (
        '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f'<title>{escape(title)}</title><main><h1>{escape(title)}</h1>'
        '<p>نتیجهٔ مورد انتظار را از راهنمای تمرین بنویس.</p></main></html>'
    )
    interface = re.sub(r"<script\b[^>]*>.*?</script>", "", text, flags=re.S | re.I)
    if interface == text:
        interface = re.sub(r"(<(?:input|button|select|textarea)\b)", r"\1 disabled", interface)
        if not re.search(r"\bdisabled\b", interface):
            interface = re.sub(r"</?details\b[^>]*>", "", interface)
            interface = re.sub(r"<summary>.*?</summary>", "", interface, flags=re.S)
    files[base + "00-start/index.html"] = shell.encode()
    files[base + "01-interface/index.html"] = interface.encode()
    files[base + "02-behaviour/index.html"] = build_behavior_stage(shell, slug)
    files[base + "03-complete/index.html"] = complete
    fault = FAULTS.get(slug)
    if fixture is None and fault:
        original, replacement = fault
        if text.count(original) != 1:
            raise ValueError(f"{slug}: broken-stage source expression must occur once")
        fixture = text.replace(original, replacement, 1).encode()
    if fixture is None:
        raise ValueError(f"{slug}: missing project-specific debugging fixture")
    files[base + "broken/index.html"] = fixture
    files[base + "solution/index.html"] = complete
    files[base + "STAGES-FA.md"] = (
        "# مراحل تمرین\n\n"
        "۱. معیار قبولی را از README بردار و از 00-start شروع کن.\n\n"
        "۲. رابط پیشنهادی را در 01-interface ببین. رفتار را در یک کپی اضافه کن.\n\n"
        "۳. نخستین رفتار را در 02-behaviour امتحان کن. سپس آزمون README را روی 03-complete اجرا کن.\n\n"
        "۴. همان آزمون را روی broken اجرا کن. نتیجهٔ واقعی را شرح بده. "
        "ابتدا محل اتصال رابط و رفتار را ببین، بعد با solution مقایسه کن.\n\n"
        "## درخواست‌های قابل کپی\n\n"
        "معیار README را همراه درخواست بفرست و هر مرحله را در یک کپی تمرین کن.\n\n"
        "### شروع\n\n"
        f"    برای «{title}» یک ورودی نمونه و نتیجهٔ قابل مشاهده بنویس. هیچ فایلی را تغییر نده.\n\n"
        "### رابط\n\n"
        "    فقط کادر ورودی و محل نتیجه را در index.html مشخص کن. رفتار را تغییر نده.\n\n"
        "### رفتار\n\n"
        f"    فقط همین رفتار را در index.html اضافه کن: {EARLY_BEHAVIOR[slug][0]} ظاهر را تغییر نده.\n\n"
        "### نسخهٔ کامل\n\n"
        "    فقط رفتارهای باقی‌ماندهٔ معیار README را اضافه کن. رفتار قبلی را دوباره بررسی کن.\n\n"
        "### عیب‌یابی\n\n"
        "    ورودی README را امتحان کن و مشاهده و انتظار را بنویس. پس از تأیید من فقط علت را اصلاح کن.\n\n"
        "## راهنمای تدریجی\n\n"
        "۱. سرنخ: ببین ورودی ثبت می‌شود و کدام بخش نتیجه با README فرق دارد.\n\n"
        "۲. روش: همان ورودی را در نسخهٔ کامل و broken امتحان کن. خط اتصال ورودی به خروجی را پیدا کن.\n\n"
        "۳. پاسخ نمونه: برای مقایسهٔ اصلاح خودت، `solution/index.html` را جداگانه باز کن.\n"
    ).encode()


def collect_files():
    files = {
        "START-FA.md": GUIDE.encode(),
        "01-tasks/index.html": (TUTORIALS / "opencode-starter.html").read_bytes(),
        "02-calculator/index.html": (TUTORIALS / "project-calculator.html").read_bytes(),
    }
    with ZipFile(TUTORIALS / "expense-lab.zip") as source:
        for language in ("fa", "en"):
            for stage in range(4):
                name = f"{language}{stage}.html"
                files[f"03-expenses/{name}"] = source.read(name)
    for folder in sorted(PROJECTS.iterdir()):
        if not folder.is_dir():
            continue
        for asset in sorted(folder.rglob("*")):
            if asset.is_file() and asset.suffix in {".html", ".md"}:
                files[f"projects/{asset.relative_to(PROJECTS).as_posix()}"] = asset.read_bytes()
        complete = files[f"projects/{folder.name}/03-complete/index.html"]
        title = (folder / "README.fa.md").read_text(encoding="utf-8").splitlines()[0].removeprefix("# ")
        add_stages(files, folder.name, title, complete)
    for slug, (title, source, check) in LEGACY_PROJECTS.items():
        files[f"projects/{slug}/README.fa.md"] = (
            f"# {title}\n\n"
            f"فایل `{source}` را در مرورگر باز کن؛ برای اجرای محلی به اینترنت یا حساب نیاز نیست. "
            "پوشهٔ assets را کنار فایل نگه دار تا فونت و ظاهر نمونه بارگذاری شوند.\n\n"
            f"## آزمون قبولی\n\n{check}\n"
        ).encode()
        fixture = files["03-expenses/fa2.html"] if slug == "expenses" else None
        complete = files[source]
        if slug == "tasks":
            complete = complete.decode().replace("</main>", """  <form id="add"><input name="title" placeholder="کار تازه" required><button>افزودن</button></form>
  <ul id="list"></ul>
  <output aria-live="polite"></output>
  <button type="button" id="undo">بازگشت</button>
</main>
<script>
const labels = [...document.querySelectorAll('main > label')];
const list = document.getElementById('list');
const output = document.querySelector('output');
let tasks = labels.map(label => ({ title: label.textContent.trim(), done: false, locked: label.querySelector('input').disabled }));
labels.forEach(label => label.remove());
const history = [];
const render = () => {
  list.replaceChildren();
  tasks.forEach((task, index) => {
    const item = document.createElement('li');
    const label = document.createElement('label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.checked = task.done;
    box.disabled = task.locked;
    box.addEventListener('change', () => {
      history.push(tasks.map(value => ({ ...value })));
      tasks[index].done = box.checked;
      render();
    });
    label.append(box, ' ' + task.title);
    item.append(label);
    list.append(item);
  });
  output.textContent = 'کارهای باقی‌مانده: ' + tasks.filter(task => !task.done).length;
};
document.getElementById('add').addEventListener('submit', event => {
  event.preventDefault();
  const input = event.currentTarget.elements.title;
  if (!input.value.trim()) return;
  history.push(tasks.map(value => ({ ...value })));
  tasks.push({ title: input.value.trim(), done: false, locked: false });
  input.value = '';
  render();
});
document.getElementById('undo').addEventListener('click', () => {
  if (!history.length) return;
  tasks = history.pop();
  render();
});
render();
</script>""").encode()
        if slug == "expenses":
            complete = complete.decode().replace(
                "let total = 0;",
                """const storageKey = 'vibehub-workshop-expenses-total';
const out = document.querySelector('output');
let total = 0;
try {
  total = Number(localStorage.getItem(storageKey)) || 0;
} catch {
  // The sandboxed preview has no persistent storage.
}
out.textContent = total;""",
            ).replace(
                'document.querySelector("output").textContent = total;',
                """out.textContent = total;
  try {
    localStorage.setItem(storageKey, String(total));
  } catch {
    // Keep the result in memory when storage is unavailable.
  }""",
            ).encode()
        add_stages(files, slug, title, complete, fixture)
    if len({name.split("/")[1] for name in files if name.startswith("projects/")}) != 18:
        raise ValueError("The starter archive must contain 18 project folders.")
    return files


def style_examples(files):
    css = (PROJECTS / "theme.css").read_bytes()
    files["assets/theme.css"] = css
    for name in ("Vazirmatn-Regular.woff2", "Vazirmatn-Bold.woff2", "OFL.txt"):
        files[f"assets/{name}"] = (FONTS / name).read_bytes()
    files["assets/guide.webp"] = (TUTORIALS / "screenshots" / "workshop-expenses-preview.webp").read_bytes()

    links = []
    for name, contents in sorted(files.items()):
        if not name.startswith("projects/") or not name.endswith("/03-complete/index.html"):
            continue
        slug = name.split("/")[1]
        readme = files[f"projects/{slug}/README.fa.md"].decode("utf-8-sig")
        title = readme.splitlines()[0].removeprefix("# ")
        links.append(f'<li><a href="{name}">{escape(title)}</a></li>')
    files["index.html"] = (
        '<!doctype html><html lang="fa" dir="rtl"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>نمونه‌های تمرینی</title><main><h1>نمونه‌های تمرینی</h1>'
        '<p>یک نمونه را باز کن. فایل‌های شروع، نسخهٔ خراب و راهنمای هر پروژه کنار نمونهٔ کامل قرار دارند.</p>'
        '<p>متن‌ها، فایل‌های نمونه و تصویر راهنما داخل همین بسته‌اند و بدون اینترنت باز می‌شوند. '
        'ارسال درخواست تازه به مدل آنلاین به اتصال و حساب نیاز دارد.</p>'
        '<img src="assets/guide.webp" alt="نمونهٔ صفحهٔ مدیریت هزینه در مرورگر" width="360">'
        f'<ul>{"".join(links)}</ul></main></html>'
    ).encode()

    for name, contents in list(files.items()):
        if not name.endswith(".html"):
            continue
        html = contents.decode("utf-8-sig")
        path = relpath("assets/theme.css", dirname(name) or ".")
        link = f'<link rel="stylesheet" href="{path}">'
        match = re.search(r"</style>", html, flags=re.I)
        if match:
            html = html[:match.end()] + link + html[match.end():]
        else:
            html = re.sub(r"(<main\b)", lambda marker: link + marker[0], html, count=1) if "<main" in html else link + html
        html = html.replace("Tahoma,sans-serif", "Vazirmatn,sans-serif").replace("Tahoma, sans-serif", "Vazirmatn, sans-serif")
        files[name] = html.encode()


def build():
    files = collect_files()
    style_examples(files)
    with ZipFile(TUTORIALS / "workshop-starter-pack.zip", "w") as archive:
        for name, contents in sorted(files.items()):
            entry = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            archive.writestr(entry, contents, compress_type=ZIP_DEFLATED)
    build_previews(files)


def build_previews(files):
    dest = ROOT / "apps/desktop/src/features/workshop/project-previews"
    dest.mkdir(exist_ok=True)
    hashes = []
    for name, content in sorted(files.items()):
        if not name.startswith("projects/") or not name.endswith("/03-complete/index.html"):
            continue
        slug = name.split("/")[1]
        html = content.decode("utf-8-sig").replace("\r\n", "\n")
        html = html.replace('<link rel="stylesheet" href="../../../assets/theme.css">', '<!-- workshop-theme -->')
        for script in re.findall(r"<script>(.*?)</script>", html, flags=re.S):
            hashes.append("'sha256-" + b64encode(sha256(script.encode()).digest()).decode() + "'")
        (dest / f"{slug}.html").write_text(html, encoding="utf-8")
    config = ROOT / "apps/desktop/src-tauri/tauri.conf.json"
    text = config.read_text(encoding="utf-8")
    text = re.sub(r"script-src 'self'[^;]*", "script-src 'self' " + " ".join(sorted(set(hashes))), text, count=1)
    text = text.replace("frame-src 'none'", "frame-src 'self'")
    config.write_text(text, encoding="utf-8")


if __name__ == "__main__":
    build()
