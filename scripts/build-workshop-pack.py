"""Build the offline starter archive from the checked-in tutorial assets."""

from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

TUTORIALS = Path(__file__).resolve().parents[1] / "apps/desktop/public/tutorials"

GUIDE = """# فایل‌های شروع کارگاه

ابتدا بسته را از حالت فشرده خارج کن. برای اجرای نمونه‌ها روی فایل HTML دوبار کلیک کن.

- پوشهٔ 01-tasks فایل شروع درس OpenCode را دارد. پس از باز شدن، هر دو کار را جداگانه تیک بزن.
- پوشهٔ 02-calculator نمونهٔ سالم ماشین‌حساب را دارد. ۱۲ و ۳ را جمع کن و تقسیم بر صفر را امتحان کن. پیش از تغییر فایل از آن کپی بگیر. به عنوان چالش، عمل تفریق را اضافه کن.
- پوشهٔ 03-expenses نمونه‌های درس رفع خطا را دارد. برای نسخهٔ فارسی، fa2.html باگ را نشان می‌دهد و fa3.html نتیجهٔ اصلاح را. ۱۰ و ۲۰ را در هر دو امتحان کن.

برای باز کردن فایل‌های بسته و تکرار تمرین‌های دستی اینترنت لازم نیست. ارسال درخواست جدید به مدل آنلاین به اتصال و حساب مناسب نیاز دارد.
"""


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
    return files


def build():
    files = collect_files()
    with ZipFile(TUTORIALS / "workshop-starter-pack.zip", "w") as archive:
        for name, contents in sorted(files.items()):
            entry = ZipInfo(name, date_time=(2026, 1, 1, 0, 0, 0))
            archive.writestr(entry, contents, compress_type=ZIP_DEFLATED)


if __name__ == "__main__":
    build()
