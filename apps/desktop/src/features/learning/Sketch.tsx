import {useRef} from 'react'
import {MessageSquare,FileCode,CheckCheck,Brain,Folder,FolderOpen,FileText,MousePointer2,Monitor,TriangleAlert,SquareTerminal,GitCommitHorizontal,GitBranch,GitMerge,Calculator,TestTube2,ListChecks,Package,KeyRound,Globe,HardDrive,Server,Archive,Clipboard,Eye,Clock,Table2,ChartColumn,Users,BookOpen,SquareCheck,Lock,Wallet,Plus,Download,Code2,Search} from 'lucide-react'
const sketches=[
['یک درخواست قابل بررسی','پنیر را اضافه کن','پنیر در فهرست','پس از تیک، صفر باقی است',MessageSquare,Plus,SquareCheck,'اگر فقط یک قلم داری، تیک آن باید شمارنده را از یک به صفر برساند.'],
['مدل چطور به فایل می‌رسد؟','مدل پیشنهاد می‌دهد','ایجنت اجازه می‌گیرد','ابزار فایل را می‌نویسد',Brain,Lock,FileCode,'تا وقتی ابزار تغییر را اعمال نکرده، متن پاسخ فقط یک پیشنهاد است.'],
['نشانی فایل را از راست بخوان','Documents','first-vibe','notes.txt',Folder,FolderOpen,FileText,'دو نام اول پوشه‌اند. برای ویرایش، فایل آخر را باز کن.'],
['پیش از دادن اجازه','پوشهٔ انتخابی','فهرست فایل‌ها','تأیید یک تغییر',FolderOpen,Search,CheckCheck,'اگر فایل آشنا را نمی‌بینی، پیش از ویرایش مسیر را بررسی کن.'],
['یک دور روی کاغذ','نگاه به چپ','انتخاب راست','پاداش صفر',Eye,MousePointer2,Wallet,'در این مثال چپ برنده است. انتخاب راست با بی‌پاسخی فرق دارد.'],
['برنامه چطور به کلیک پاسخ می‌دهد؟','نام کار را بنویس','افزودن را بزن','یک سطر تازه',FileText,MousePointer2,ListChecks,'یک کلیک باید دقیقاً یک سطر بسازد. با متن خالی هم امتحان کن.'],
['فرم بودجه با یک ورودی نامعتبر','هزینهٔ منفی','پیام کنار فیلد','اصلاح همان مقدار',Wallet,TriangleAlert,CheckCheck,'کاربر باید بتواند ورودی را بدون پر کردن دوبارهٔ فرم اصلاح کند.'],
['قبل و بعد از انتخاب','کارت‌ها قفل‌اند','کلیک آزاد است','انتخاب ثبت شد',Lock,MousePointer2,SquareCheck,'فقط در وضعیت میانی می‌توان پاسخ داد. کلیک دوم نباید نتیجه را عوض کند.'],
['دستور را از پوشهٔ درست اجرا کن','Get-Location','Get-ChildItem','دستور اجرا',FolderOpen,ListChecks,SquareTerminal,'اول مسیر، بعد نام فایل‌ها و در پایان دستور موردنظر را بررسی کن.'],
['یک تغییر کجا ذخیره می‌شود؟','فایل ویرایش‌شده','git add','git commit',FileCode,Clipboard,GitCommitHorizontal,'فقط تغییرهای آماده‌شده در ثبت بعدی قرار می‌گیرند.'],
['از کلیک تا CSV','پاسخ در مهلت','یک ردیف در حافظه','دریافت فایل',Clock,Table2,Download,'بستن صفحه قبل از دانلود می‌تواند ردیف‌های داخل حافظه را از بین ببرد.'],
['پاسخ دستیار را برعکس بررسی کن','بودجه ۱۰۰۰','هزینه ۲۵۰','مانده ۷۵۰',Wallet,Calculator,CheckCheck,'۷۵۰ را با ۲۵۰ جمع کن. اگر به ۱۰۰۰ رسیدی، این مثال از آزمون عبور کرده است.'],
['سه ورودی برای یک قانون','کمتر از بودجه','برابر با بودجه','بیشتر از بودجه',TestTube2,Calculator,TriangleAlert,'برای بودجهٔ ۱۰۰۰، هزینه‌های ۹۹۹، ۱۰۰۰ و ۱۰۰۱ را جدا امتحان کن.'],
['هم‌جهتی همیشه برد نیست','نگاه راست','انتخاب راست','برنده چپ',Eye,MousePointer2,Wallet,'یک ردیف که پیروی در آن درست و برد نادرست باشد، جابه‌جایی دو ستون را آشکار می‌کند.'],
['رابطهٔ آزمون و کد','test_budget.py','import','budget.py',ListChecks,Code2,FileCode,'فایل آزمون تابع را از فایل برنامه می‌خواند. با جابه‌جایی فایل، مسیر وارد کردن تابع را بازبینی کن.'],
['بازنویسی بدون تغییر نتیجه','اجرای آزمون','بهبود نام‌ها','اجرای دوباره',ListChecks,FileCode,CheckCheck,'با ورودی‌های یکسان، خروجی دو اجرا باید یکی بماند.'],
['تغییر را جدا بررسی کن','شاخهٔ تازه','ثبت تغییر کوچک','ادغام پس از بررسی',GitBranch,GitCommitHorizontal,GitMerge,'پیش از ادغام، تفاوت شاخه‌ها و نتیجهٔ آزمون را مرور کن.'],
['مخرج نمودار از کجا می‌آید؟','۵ فرصت','۴ پاسخ معتبر','۳ پیروی از ۴',Table2,CheckCheck,ChartColumn,'یک بی‌پاسخی را کنار گذاشتیم. نرخ پیروی در این مثال ۷۵ درصد است.'],
['از دستور روزمره تا مهارت','کار تکراری','SKILL.md','آزمون روی مثال تازه',MessageSquare,BookOpen,TestTube2,'با مثال جدید بسنج که مهارت قاعده را اجرا می‌کند یا فقط مثال قبلی را تکرار می‌کند.'],
['مسیر یک درخواست مدل','برنامهٔ محلی','درگاه با کلید','پاسخ سرویس',Monitor,KeyRound,Server,'کلید را در تنظیمات امن برنامه نگه دار. آن را در متن درخواست یا تصویر خطا نگذار.'],
['یک صفحهٔ محلی چطور باز می‌شود؟','مرورگر','127.0.0.1','سرور روی رایانه',Globe,HardDrive,Server,'بستن فرایند سرور، دسترسی مرورگر به این نشانی را قطع می‌کند.'],
['آزمون واقعی تحویل','فایل‌های ثبت‌شده','بستهٔ ZIP','اجرا در پوشهٔ تازه',GitCommitHorizontal,Archive,FolderOpen,'یک پوشهٔ خالی نشان می‌دهد چه فایل‌هایی از بسته جا مانده‌اند.'],
['نفر دوم چه چیزی را کنترل می‌کند؟','بستهٔ پروژه','اجرای مستقل','مقایسهٔ گزارش',Package,Users,ChartColumn,'اگر فایل ورودی و روش یکسان باشند، صورت و مخرج هر میله باید با گزارش تو برابر باشند.']
] as const
export function Sketch({index}:{index:number}){
 const ref=useRef<HTMLDialogElement>(null)
 const row=sketches[index];if(!row)return null
 const [title,a,b,c,A,B,C,caption]=row
 const drawing=<span className="sketch-art"><strong>{title}</strong><span className="sketch-panels">{[A,B,C].map((Icon,j)=><span key={j}><svg viewBox="0 0 170 92" aria-hidden="true"><rect x="14" y="5" width="142" height="82" rx="14" fill={['#dbe8ff','#fcebd3','#cceee4'][j]}/><circle cx="85" cy="46" r="32" fill="#ffffffc9"/><Icon x="65" y="26" width="40" height="40" strokeWidth="1.7" color={['#355eb3','#98511d','#096d5d'][j]}/></svg><b dir="auto">{[a,b,c][j]}</b></span>)}</span></span>
 return <figure className="sketch"><button aria-label={'بزرگ‌نمایی '+title} onClick={()=>ref.current?.showModal()}>{drawing}</button><figcaption>{caption}</figcaption><dialog ref={ref} onClick={()=>ref.current?.close()}>{drawing}<button>بستن ×</button></dialog></figure>
}
