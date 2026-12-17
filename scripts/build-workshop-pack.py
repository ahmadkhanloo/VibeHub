"""Build the offline starter archive from the checked-in tutorial assets."""

from pathlib import Path
from html import escape
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
TUTORIALS = ROOT / "apps/desktop/public/tutorials"
PROJECTS = ROOT / "content/workshop-projects"

GUIDE = """# فایل‌های شروع کارگاه

ابتدا بسته را از حالت فشرده خارج کن. برای اجرای نمونه‌ها روی فایل HTML دوبار کلیک کن.

- پوشهٔ 01-tasks فایل شروع درس OpenCode را دارد. پس از باز شدن، هر دو کار را جداگانه تیک بزن.
- پوشهٔ 02-calculator نمونهٔ سالم ماشین‌حساب را دارد. ۱۲ و ۳ را جمع کن و تقسیم بر صفر را امتحان کن. پیش از تغییر فایل از آن کپی بگیر. به عنوان چالش، عمل تفریق را اضافه کن.
- پوشهٔ 03-expenses نمونه‌های درس رفع خطا را دارد. برای نسخهٔ فارسی، fa2.html باگ را نشان می‌دهد و fa3.html نتیجهٔ اصلاح را. ۱۰ و ۲۰ را در هر دو امتحان کن.
- پوشهٔ projects همهٔ ۱۸ پروژهٔ مسیر را دارد. از README هر پروژه شروع کن و با دادهٔ فرضی تمرین کن.
- 00-start یک صفحهٔ شروع برای ساخت مستقل است. 01-interface پوستهٔ رابط را برای طراحی نشان می‌دهد. 03-complete نمونهٔ اجرایی است. broken نسخه‌ای برای پیدا کردن علت اجرا نشدن رفتار است. solution فایل سالم را برای مقایسه دارد.

برای باز کردن فایل‌های بسته و تکرار تمرین‌های دستی اینترنت لازم نیست. ارسال درخواست جدید به مدل آنلاین به اتصال و حساب مناسب نیاز دارد.
"""

LEGACY_PROJECTS = {
    "tasks": ("فهرست کارها", "01-tasks/index.html", "دو کار را جداگانه تیک بزن."),
    "calculator": ("ماشین‌حساب", "02-calculator/index.html", "۱۲ و ۳ را جمع کن و تقسیم بر صفر را امتحان کن."),
    "expenses": ("هزینه‌ها", "03-expenses/fa3.html", "هزینهٔ ۱۰ و ۲۰ را وارد کن تا جمع ۳۰ شود."),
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
}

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
    files[base + "03-complete/index.html"] = complete
    fault = FAULTS.get(slug)
    if fixture is None and fault:
        original, replacement = fault
        if text.count(original) != 1:
            raise ValueError(f"{slug}: broken-stage source expression must occur once")
        fixture = text.replace(original, replacement, 1).encode()
    files[base + "broken/index.html"] = fixture or interface.encode()
    files[base + "solution/index.html"] = complete
    files[base + "STAGES-FA.md"] = (
        "# مراحل تمرین\n\n"
        "۱. معیار قبولی را از README بردار و از 00-start شروع کن.\n\n"
        "۲. رابط پیشنهادی را در 01-interface ببین. رفتار را در یک کپی اضافه کن.\n\n"
        "۳. آزمون README را روی فایل ساخته‌شده و 03-complete اجرا کن.\n\n"
        "۴. همان آزمون را روی broken اجرا کن. نتیجهٔ واقعی را شرح بده. "
        "ابتدا محل اتصال رابط و رفتار را ببین، بعد با solution مقایسه کن.\n"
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
        files[f"projects/{slug}/README.fa.md"] = f"# {title}\n\n## آزمون قبولی\n\n{check}\n".encode()
        fixture = files["03-expenses/fa2.html"] if slug == "expenses" else None
        add_stages(files, slug, title, files[source], fixture)
    if len({name.split("/")[1] for name in files if name.startswith("projects/")}) != 18:
        raise ValueError("The starter archive must contain 18 project folders.")
    return files


def build():
    files = collect_files()
    with ZipFile(TUTORIALS / "workshop-starter-pack.zip", "w") as archive:
        for name, contents in sorted(files.items()):
            entry = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            archive.writestr(entry, contents, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    build()
