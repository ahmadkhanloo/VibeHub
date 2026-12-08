// Cursor shares the VS Code workbench. These selectors stay limited to chat
// content and the chat composer, leaving the Monaco editor and terminal LTR.
import { buildScopedTextCss } from '../rtl-style.mjs';

export const STYLE_ID = 'vibehub-cursor-rtl-v1';
// The element that holds a typed prompt is a direction root: its own direction
// decides whether start-aligned lines hug the right. Inline code inside it stays
// LTR through its own dir attribute or the isolate guard.
const PROSE_ROOTS = ['.interactive-session', '.chat-list', '.chat-input'];
export const DIRECTION_SELECTORS = [
  ...PROSE_ROOTS,
  '.interactive-input-part [contenteditable="true"]',
  '.chat-input [contenteditable="true"]',
];
const GUARD_SELECTORS = [
  `${PROSE_ROOTS[0]} :is(pre,code,kbd,samp)`,
  `${PROSE_ROOTS[0]} :is(pre,code,kbd,samp) *`,
  '.monaco-editor',
  '.monaco-editor *',
  '.xterm',
  '.xterm *',
];

export const CSS_TEXT = buildScopedTextCss({
  prose: [
    `${PROSE_ROOTS[0]} :is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th)`,
    PROSE_ROOTS[1],
  ],
  composers: DIRECTION_SELECTORS.slice(PROSE_ROOTS.length),
  guards: GUARD_SELECTORS,
});

export function injectSource(fontFaces = '') {
  return `(() => {
    const id = ${JSON.stringify(STYLE_ID)};
    const selector = ${JSON.stringify(DIRECTION_SELECTORS.join(','))};
    const resolveDirection = text => /[\\u0590-\\u08ff]/u.test(text) ? 'rtl' : /[A-Za-z]/.test(text) ? 'ltr' : null;
    const markDirections = root => {
      if (!root || typeof root.querySelectorAll !== 'function') return;
      const mark = element => {
        if (element.hasAttribute('dir')) return;
        const direction = resolveDirection(element.textContent || '');
        if (direction) element.setAttribute('dir', direction);
      };
      if (root.nodeType === 1 && root.matches(selector)) mark(root);
      for (const element of root.querySelectorAll(selector)) mark(element);
    };
    if (!document.getElementById(id)) {
      const style = document.createElement('style');
      style.id = id;
      style.textContent = ${JSON.stringify(CSS_TEXT + fontFaces)};
      (document.head || document.documentElement).appendChild(style);
    }
    markDirections(document);
    const previous = window.__vibehubCursorRtlObserver;
    if (previous) previous.disconnect();
    const observer = new MutationObserver(records => records.forEach(record => [...record.addedNodes].forEach(node => { if (node.nodeType === 1) markDirections(node); })));
    observer.observe(document, { childList: true, subtree: true });
    window.__vibehubCursorRtlObserver = observer;
  })();`;
}
