import { useState, useEffect } from 'react';
import zcodeLogo from '@/assets/apps/zcode.png';
import qoderLogo from '@/assets/apps/qoder.png';
import deepseekLogo from '@/assets/apps/deepseek.png';
import freebuffLogo from '@/assets/apps/freebuff.png';
import mimoLogo from '@/assets/apps/mimocode.png';
import opencodeLogo from '@/assets/apps/opencode.png';
import antigravityLogo from '@/assets/apps/antigravity.png';
import claudeLogo from '@/assets/apps/claude.png';
import minimaxLogo from '@/assets/apps/minimax.png';
import codexLogo from '@/assets/apps/codex.png';
import chatgptLogo from '@/assets/apps/chatgpt.svg';
import kiloLogo from '@/assets/apps/kilo.png';
import kiroLogo from '@/assets/apps/kiro.png';
import crewLogo from '@/assets/apps/kirocrew.png';
import copilotLogo from '@/assets/apps/copilot.svg';
import piLogo from '@/assets/apps/pi.svg';
import cursorLogo from '@/assets/apps/cursor.png';
import { AppWindow, Terminal } from 'lucide-react';

const logos: Record<string, string> = {
  zcode: zcodeLogo,
  qoder: qoderLogo,
  'deepseek-harness': deepseekLogo,
  'freebuff-desktop': freebuffLogo,
  'kilo-desktop': kiloLogo,
  'kiro-ide': kiroLogo,
  kirocrew: crewLogo,
  'copilot-cli': copilotLogo,
  pi: piLogo,
  mimocode: mimoLogo,
  opencode: opencodeLogo,
  'antigravity-ide': antigravityLogo,
  'claude-code': claudeLogo,
  'claude-desktop': claudeLogo,
  'minimax-code': minimaxLogo,
  chatgpt: chatgptLogo,
  codex: codexLogo,
  cursor: cursorLogo,
};

export function AppLogo({ appId, name, size = 44, rtl = false, cli = false }: { appId: string; name: string; size?: number; rtl?: boolean; cli?: boolean }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [appId]);
  const darkBackground = ['opencode', 'freebuff-desktop', 'mimocode', 'antigravity-ide'].includes(appId);
  const logo = logos[appId];
  const Fallback = cli ? Terminal : AppWindow;

  return (
    <span
      aria-hidden="true"
      className={`vh-app-logo ${rtl ? 'vh-app-logo-rtl' : ''} ${darkBackground ? 'vh-app-logo-dark' : ''}`}
      style={{ width: size, height: size }}
    >
      {logo && !failed ? (
        <img src={logo} alt="" onError={() => setFailed(true)} className="h-full w-full object-contain" />
      ) : (
        <Fallback size={Math.min(size, 24)} aria-hidden="true" />
      )}
      {rtl && <span className="vh-rtl-mark">RTL</span>}
    </span>
  );
}
