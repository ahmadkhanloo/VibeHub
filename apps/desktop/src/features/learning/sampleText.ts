// These strings belong only to bundled executable examples. Never interpolate feed data into HTML.
const labels:Record<string,[string,string]>={
'کارهای من':['My tasks','我的任务'],'کار تازه':['New task','新任务'],'افزودن':['Add','添加'],'باقی‌مانده':['Remaining','剩余'],'نام کار را بنویس':['Enter a task','输入任务名称'],
'آزاد کردن انتخاب':['Unlock choice','解锁选择'],'آزمایش دو کارت':['Two-card experiment','双卡实验'],'از نو':['Reset','重置'],'انتخاب کن':['Choose','请选择'],'صفر امتیاز':['0 points','0 分'],'منتظر':['Waiting','等待中'],'پیش از برداشتن نوارها کلیک را امتحان کن':['Try clicking before the bars disappear','尝试在灰条消失前点击'],'یک انتخاب':['One choice','一次选择'],'۵ امتیاز':['5 points','5 分'],
'آماده‌ای؟':['Ready?','准备好了吗？'],'انتخاب ثبت شد':['Choice recorded','已记录选择'],'اگر درست انتخاب کنی، عدد روی کارت را می‌گیری':['A correct choice earns the value on the card','选对可获得牌面分数'],'با روشن شدن کارت‌ها کلیک کن یا کلید':['When the cards light up, click or press','牌亮起后点击或按'],'بدون امتیاز':['No reward','未得分'],'برای راست را بزن':['for right','选右'],'برای چپ و':['for left and','选左，'],'بردی':['You won','获胜'],'برنده':['Winner','获胜侧'],'تعداد دور':['Trials','轮数'],'توالی شبیه‌سازی‌شده':['Simulated sequence','模拟序列'],'دریافت':['Download','下载'],'دور بعد':['Next trial','下一轮'],'ذخیره در سرور تأیید نشد':['Server save unconfirmed','服务器保存未确认'],'ذخیره در':['Saved in','已保存至'],'راست':['Right','右'],'ردیف در حافظه':['rows in memory','行已存入内存'],'ردیف':['rows','行'],'زمان تمام شد':['Time up','超时'],'شروع':['Start','开始'],'شش ثانیه فرصت داری':['You have six seconds','你有六秒时间'],'فایل را ذخیره کردی؟ با شروع دوباره، جدول قبلی از حافظه پاک می‌شود':['Saved your file? Restarting clears the previous table from memory','已保存文件吗？重新开始会清空内存中的旧表格'],'مجموع':['Total','总分'],'منتظر بمان':['Please wait','请稍候'],'پایان':['End','结束'],'پوشهٔ دانلود را بررسی کن':['Check Downloads','检查下载文件夹'],'چپ':['Left','左'],'کارگاه پژوهش':['Research workshop','研究工作坊'],'کدام کارت می‌برد؟':['Which card wins?','哪张牌会赢？'],'۱۲۰ دور':['120 trials','120 轮'],'۵ دور':['5 trials','5 轮'],'دور':['Trial','轮']
};
export function sampleText(html:string,lang:'fa'|'en'|'zh'){
 if(lang==='fa')return html;
 let out=html.replace('dir="rtl"','dir="ltr"').replace('lang="fa"','lang="'+lang+'"');
 for(const k of Object.keys(labels).sort((a,b)=>b.length-a.length))out=out.replaceAll(k,labels[k]![lang==='en'?0:1]);
 return out;
}
