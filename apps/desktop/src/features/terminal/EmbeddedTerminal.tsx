import { useEffect, useRef } from 'react';
import { Channel, invoke } from '@tauri-apps/api/core';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { Buffer } from 'buffer';
import { Relay } from './rtlfix/relay.mjs';
import '@xterm/xterm/css/xterm.css';

export interface TerminalTab {
  id: number;
  title: string;
  command?: string;
  codexAccountId?: string;
  cwd?: string;
  themed: boolean;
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
    const term = new Terminal({ cursorBlink: true, fontFamily: 'VibeHub Nerd, Consolas, monospace', fontSize: 14, lineHeight: 1.2, theme: { background: '#0c1019', foreground: '#e3e8f4', cursor: '#b28aff', selectionBackground: '#7556af88' }, scrollback: 5000 });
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
    void document.fonts.load('14px "VibeHub Nerd"').then(() => {
      if (disposed) return;
      term.options.fontFamily = 'VibeHub Nerd, Consolas, monospace';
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
      disposed = true; clearTimeout(flushTimer); resize.disconnect(); input.dispose(); term.dispose();
      instance.current = null;
      void startup.then(async () => { if (started) await invoke('embedded_terminal_stop', { sessionId }); }).catch(report);
    };
  }, [tab, onExit]);
  useEffect(() => {
    if (visible) instance.current?.focus();
  }, [visible]);
  return <div ref={host} className="vh-embedded-terminal" dir="ltr" />;
}
