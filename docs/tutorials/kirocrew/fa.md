# KiroCrew CLI

KiroCrew با Kiro CLI و Kiro IDE متفاوت است. دسترسی به عامل و حساب Kiro از ایران در VibeHub آزمایش نشده است. [راهنمای رسمی ویندوز](https://github.com/kirodotdev/KiroCrew/blob/main/docs/guides/windows-install.md) را برای نصب و پیش‌نیازها ببینید.

در PowerShell ابتدا `kirocrew token` را اجرا کنید. اگر دستور شناخته نشد و نسخهٔ دسکتاپ KiroCrew نصب است، در نسخه‌ای که مسیر Scripts دارد از این دستور استفاده کنید:

```powershell
& "$env:LOCALAPPDATA\Programs\KiroCrew\resources\backend-dist\kirocrew-backend\Scripts\kirocrew.cmd" token
```

در بعضی نسخه‌ها فایل در پوشهٔ `bin` به‌جای `Scripts` قرار دارد؛ مسیر نصب واقعی خود را بررسی کنید. اگر gateway اجرا نیست، همین دستور را با `gateway` به‌جای `token` در یک پنجرهٔ جدا اجرا و آن را باز نگه دارید. لینک محلی خروجی را در مرورگر باز کنید؛ توکن را به کسی ندهید. پیام هشدار پیکربندی را جداگانه بررسی کنید و آن را معادل شکست دستور ندانید.

تصویر زیر نمونهٔ فهرست CLIها در VibeHub را با Pi نشان می‌دهد.

![نمونهٔ کاشی Pi CLI در فهرست VibeHub](../../../apps/desktop/public/tutorials/screenshots/pi-vibehub.webp)
