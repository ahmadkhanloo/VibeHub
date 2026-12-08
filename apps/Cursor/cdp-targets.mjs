/** Match only Cursor's Electron workbench renderer. */
export function isCursorPageTarget(target) {
  if (target?.type !== 'page') return false;
  try {
    const url = new URL(target.url);
    return ['file:', 'vscode-file:'].includes(url.protocol) && /\/workbench\/workbench\.html$/.test(url.pathname);
  } catch {
    return false;
  }
}
