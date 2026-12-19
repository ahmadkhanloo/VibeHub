import { useEffect, useState } from 'react';
import { check } from '@tauri-apps/plugin-updater';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { sendNotification } from '@tauri-apps/plugin-notification';
import { useSettings } from './settings';
import { useCatalog, classifyOffers } from '@/lib/catalog';
import { ipc } from '@/services/ipc';
import { notificationEvents } from '@core';
import { contentText } from '@/lib/content-language';

export function FeedActivity() {
  const { settings } = useSettings();
  const { offers } = useCatalog();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      void import('@/features/learning/courseStore').then(m=>m.syncCourse(true)).catch(()=>{});
      let last = 0;
      try { last = JSON.parse(localStorage.getItem('vibehub.feed.success.v1') ?? '{}')[settings.feedBaseUrl] ?? 0; } catch { /* Retry invalid cache. */ }
      if (!Number.isFinite(last) || Date.now() - last >= 15 * 60000) void ipc.feedSync(settings.feedBaseUrl).catch(() => { /* The IPC service retains cached content and records the failure. */ });
    };
    refresh(); window.addEventListener('focus', refresh); window.addEventListener('online',refresh);
    const timer = setInterval(refresh, 15 * 60000);
    return () => { clearInterval(timer); window.removeEventListener('focus', refresh); window.removeEventListener('online',refresh); };
  }, [settings.feedBaseUrl]);
  useEffect(() => {
    let busy = false, disposed = false;
    const notify = async () => {
      if (!settings.nativeNotifications || busy) return;
      busy = true;
      try {
        let sent: string[] = []; try { sent = JSON.parse(localStorage.getItem('vibehub.notifiedOffers.v2') ?? '[]'); if (!Array.isArray(sent)) sent = []; } catch { /* Corrupt notification cache. */ }
        const events = notificationEvents(classifyOffers(offers), new Date(), settings.quietHours);
        const announced = new Set<string>();
        for (const event of events) {
          if (disposed || sent.includes(event.key)) continue;
          const lang = settings.language;
          if (!announced.has(event.offer.offerId)) await sendNotification({ title: contentText(event.offer.title, lang), body: event.kind === 'expiry' ? (lang === 'fa' ? 'مهلت این آفر رو به پایان است.' : lang === 'zh' ? '此优惠即将到期。' : 'This offer expires soon.') : event.kind === 'claim' ? (lang === 'fa' ? 'پنجرهٔ دریافت روزانه باز است؛ وضعیت دریافت را در اپ اصلی بررسی کنید.' : lang === 'zh' ? '每日领取时段已开放，请在原应用中查看领取状态。' : 'The daily claim window is open. Check the original app for claim status.') : contentText(event.offer.summary, lang) });
          announced.add(event.offer.offerId);
          sent.push(event.key); localStorage.setItem('vibehub.notifiedOffers.v2', JSON.stringify(sent.slice(-500)));
        }
      } catch { /* System permission is requested only from explicit notification settings. */ }
      finally { busy = false; }
    };
    void notify(); const timer = setInterval(() => void notify(), 60000);
    return () => { disposed = true; clearInterval(timer); };
  }, [offers, settings.nativeNotifications, settings.language, settings.quietHours]);
  return settings.autoUpdateCheck ? <ReleaseNotice/> : null;
}

function ReleaseNotice(){
  const {t}=useTranslation('settings');
  const [version,setVersion]=useState('');
  const [later,dismiss]=useState('');
  useEffect(()=>{
    let disposed=false, busy=false, next=0;
    async function refresh(){
      if(disposed||busy||Date.now()<next||document.visibilityState!=='visible')return;
      busy=true;
      try{
        // The native updater selects only a newer compatible stable release.
        const release=await check({timeout:15000});
        if(!disposed)setVersion(release?.version??'');
        next=Date.now()+15*60000;
        await release?.close();
      }catch{ next=Date.now()+60000; }
      finally{ busy=false; }
    }
    const online=()=>{next=0;void refresh()};
    const timer=setInterval(refresh,60000);
    window.addEventListener('online',online);
    window.addEventListener('focus',refresh);
    void Promise.resolve().then(refresh);
    return ()=>{
      disposed=true;
      clearInterval(timer);
      window.removeEventListener('online',online);
      window.removeEventListener('focus',refresh);
    };
  },[]);
  if(!version||version===later)return null;
  return <div role="status" data-testid="release-notice" className="vh-card mb-4 flex flex-wrap items-center gap-3 p-3 text-sm">
    <strong>{t('updates.notice',{version})}</strong>
    <Link className="vh-link" to="/settings?section=updates">{t('updates.checkNow')}</Link>
    <button className="vh-button vh-button-secondary" onClick={()=>dismiss(version)}>{t('updates.later')}</button>
  </div>;
}
