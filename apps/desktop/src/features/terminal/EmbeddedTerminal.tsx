import { useEffect, useRef } from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import { Terminal, type ITheme } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { Buffer } from 'buffer';
import { Relay } from './rtlfix/relay.mjs';
import '@xterm/xterm/css/xterm.css';

const FALLBACK_FONT = '"Courier New", Consolas, monospace';
const TERMINAL_FONT = `"VibeHub Nerd", "VibeHub Terminal Arabic", ${FALLBACK_FONT}`;

export interface TerminalTab {
  id: number;
  title: string;
  command?: string;
  codexAccountId?: string;
  cwd?: string;
  themed: boolean;
}

const ANSI_THEME = {
  light: {
    black: '#333333', red: '#a82f36', green: '#306330', yellow: '#775500',
    blue: '#2453a2', magenta: '#813e8f', cyan: '#21656c', white: '#53565d',
    brightBlack: '#62666b', brightRed: '#ad2437', brightGreen: '#346c36', brightYellow: '#805600',
    brightBlue: '#2458b2', brightMagenta: '#883e94', brightCyan: '#1b6874', brightWhite: '#303339',
  },
  dark: {
    black: '#25282b', red: '#e68588', green: '#a0ca8d', yellow: '#e5c27b',
    blue: '#8faeec', magenta: '#cba1db', cyan: '#8acbd0', white: '#d9dce2',
    brightBlack: '#89919a', brightRed: '#f0a2a3', brightGreen: '#b3db9f', brightYellow: '#f0d496',
    brightBlue: '#a6c5fa', brightMagenta: '#e2b8ea', brightCyan: '#a0dde1', brightWhite: '#f3f5f8',
  },
};

function terminalColors(element: HTMLElement): ITheme {
  const styles = getComputedStyle(element);
  const background = styles.getPropertyValue('--terminal-background').trim();
  const foreground = styles.getPropertyValue('--terminal-text').trim();
  const accent = styles.getPropertyValue('--terminal-accent').trim();
  return {
    ...ANSI_THEME[document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light'],
    background, foreground, cursor: accent, cursorAccent: background,
    selectionBackground: accent, selectionForeground: background,
  };
}

export function TerminalSession({ onError, onExit, tab, visible }: { onError: (cause: unknown) => void; onExit: (id: number) => void; tab: TerminalTab; visible: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const instance = useRef<Terminal>(null);
  const errorHandler = useRef(onError);
  errorHandler.current = onError;
  useEffect(() => {
    if (!host.current) return;
    let disposed = false, started = false;
    let inputQueue: Promise<void> = Promise.resolve();
    const report = (cause: unknown) => { if (!disposed) errorHandler.current(cause); };
    const sessionId = tab.id;
    const send = (data: string) => {
      inputQueue = inputQueue.then(async () => {
        if (!disposed) await invoke('embedded_terminal_write', { sessionId, data });
      }).catch(report);
    };
    const pendingInput: string[] = [];
    const element = host.current.parentElement!;
    const term = new Terminal({
      cursorBlink: true, fontFamily: FALLBACK_FONT, fontSize: 14, lineHeight: 1.2,
      theme: terminalColors(element), minimumContrastRatio: 4.5, scrollback: 5000,
    });
    let themeFrame = 0;
    const themeObserver = new MutationObserver(() => {
      cancelAnimationFrame(themeFrame);
      themeFrame = requestAnimationFrame(() => { term.options.theme = terminalColors(element); });
    });
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-theme', 'data-accent'] });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host.current);
    instance.current = term;
    fit.fit();
    const relay = new Relay({ cols: term.cols, rows: term.rows, cursor: [0, 0] });
    let relayFailed = false;
    let flushTimer: ReturnType<typeof setTimeout> | undefined;
    const failRelay = (cause: unknown) => { relayFailed = true; clearTimeout(flushTimer); errorHandler.current(cause); };
    const flush = () => {
      if (relayFailed || disposed) return;
      try { const data = relay.tick(); if (data.length) term.write(data); }
      catch (cause) { failRelay(cause); }
    };
    let size = { cols: term.cols, rows: term.rows };
    const refit = () => {
      if (disposed || !host.current?.clientWidth) return;
      fit.fit();
      if (size.cols === term.cols && size.rows === term.rows) return;
      size = { cols: term.cols, rows: term.rows };
      if (!relayFailed) {
        try { relay.resize(size.cols, size.rows); flush(); }
        catch (cause) { failRelay(cause); }
      }
      if (started) void invoke('embedded_terminal_resize', { sessionId, ...size }).catch(report);
    };
    void Promise.all([
      document.fonts.load('14px "VibeHub Nerd"'),
      document.fonts.load('14px "VibeHub Terminal Arabic"', 'ﺳﻼﻡ۱۲۳'),
    ]).then(() => {
      if (disposed) return;
      term.options.fontFamily = TERMINAL_FONT;
      refit();
    }).catch(report);
    const output = new Channel<number[]>();
    output.onmessage = bytes => {
      if (disposed) return;
      if (!bytes.length) {
        onExit(sessionId);
        return;
      }
      if (relayFailed) { term.write(new Uint8Array(bytes)); return; }
      try {
        const rendered = relay.push(Buffer.from(bytes));
        if (rendered.length) term.write(rendered);
        clearTimeout(flushTimer);
        flushTimer = setTimeout(flush, 30);
      } catch (cause) { failRelay(cause); term.write(new Uint8Array(bytes)); }
    };
    const input = term.onData(data => {
      let mapped = data;
      if (!relayFailed) {
        try { mapped = relay.input(Buffer.from(data, 'utf8')).toString('utf8'); }
        catch (cause) { failRelay(cause); }
      }
      if (started) send(mapped); else pendingInput.push(mapped);
    });
    const resize = new ResizeObserver(refit);
    resize.observe(host.current);
    const startup = Promise.resolve().then(async () => {
      if (disposed) return;
      const initialSize = size;
      await invoke('embedded_terminal_start', { sessionId, output, ...initialSize, commandText: tab.command ?? null, cwd: tab.cwd ?? null, themed: tab.themed, ...(tab.codexAccountId ? { codexAccountId: tab.codexAccountId } : {}) });
      started = true;
      if (disposed) return;
      if (size !== initialSize) void invoke('embedded_terminal_resize', { sessionId, ...size }).catch(report);
      if (pendingInput.length) send(pendingInput.splice(0).join(''));
    }).catch(cause => {
      if (!disposed) onExit(sessionId);
      report(cause);
    });
    return () => {
      disposed = true; clearTimeout(flushTimer); resize.disconnect(); themeObserver.disconnect(); cancelAnimationFrame(themeFrame); input.dispose(); term.dispose();
      instance.current = null;
      void startup.then(async () => { if (started) await invoke('embedded_terminal_stop', { sessionId }); }).catch(report);
    };
  }, [tab, onExit]);
  useEffect(() => {
    if (visible) instance.current?.focus();
  }, [visible]);
  return <div className="vh-embedded-terminal" dir="ltr">
    <div ref={host} className="vh-embedded-terminal-grid" />
  </div>;
}
