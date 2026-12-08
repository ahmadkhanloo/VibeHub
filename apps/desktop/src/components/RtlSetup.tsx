import { useRef, useState } from 'react';
import { CheckCircle2, Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { openUrl } from '@tauri-apps/plugin-opener';
import { useSettings } from '@/app/settings';
import { ipc } from '@/services/ipc';
import { Button, ErrorNotice, Modal } from './ui';

export function RtlSetup({ id, name, available, configured, onReady, onRetry }: { id: string; name: string; available: boolean; configured: boolean; onReady?: () => void; onRetry?: () => Promise<void> }) {
  const { t } = useTranslation('ux');
  const { update } = useSettings();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const operation = useRef(false);
  const label = configured ? 'rtlRepairFor' : onRetry ? 'rtlRecheckFor' : 'rtlSetupFor';
  const setup = async () => {
    if (operation.current) return;
    operation.current = true; setBusy(true); setError(null);
    try {
      const result = await ipc.rtlSetup(id);
      if (!result.ok) throw new Error(t('rtlSetupFailed'));
      update(current => ({
        launchModeByApp: { ...current.launchModeByApp, [id]: 'rtl' },
      }));
      onReady?.(); setOpen(false);
    } catch (cause) { setError(cause); }
    finally { operation.current = false; setBusy(false); }
  };
  return <>
    <Button size="sm" variant="ghost" className="vh-rtl-setup-button" aria-label={t(label, { name })} title={t(label, { name })} onClick={() => { setError(null); setOpen(true); }}>
      {configured ? <CheckCircle2 size={14} aria-hidden="true" /> : <Download size={14} aria-hidden="true" />}{configured ? t('rtlRepair') : <bdi dir="ltr">RTL</bdi>}
    </Button>
    {open && <Modal open={open} title={t(label, { name })} busy={busy} onClose={() => setOpen(false)}>
      <p className="text-sm leading-7">{t(onRetry ? 'rtlStatusUnavailable' : available ? 'rtlSetupHint' : 'rtlSetupMissing', { name })}</p>
      {id === 'antigravity' && <p className="mt-3 text-sm text-warning">{t('rtlExperimental')}</p>}
      {error != null && <ErrorNotice error={error} />}
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button disabled={busy} onClick={() => setOpen(false)}>{t('common:cancel')}</Button>
        {onRetry ? <Button variant="primary" loading={busy} onClick={async () => {
          setBusy(true);
          try { await onRetry(); setOpen(false); } catch (cause) { setError(cause); }
          finally { setBusy(false); }
        }}>{t('retry')}</Button> : available ? <Button variant="primary" loading={busy} onClick={() => void setup()}>{t(configured ? 'rtlRepair' : 'rtlSetupShort')}</Button>
          : <Button variant="primary" onClick={() => void openUrl('https://github.com/ahmadkhanloo/VibeHub/releases').catch(setError)}>{t('rtlSetupDownload')}</Button>}
      </div>
    </Modal>}
  </>;
}
