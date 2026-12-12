// Cursor shares the VS Code workbench. These selectors stay limited to chat
// content and the chat composer, leaving the Monaco editor and terminal LTR.
import { buildDirectionResolverSource } from '../rtl-direction.mjs';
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
  // Every direction root hands its direction to what it contains, so code inside
  // any of them has to be carved out, not only inside the chat session root.
  ...DIRECTION_SELECTORS.map((root) => `${root} :is(pre,code,kbd,samp)`),
  ...DIRECTION_SELECTORS.map((root) => `${root} :is(pre,code,kbd,samp) *`),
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
    ${buildDirectionResolverSource()}
    if (!document.getElementById(id)) {
      const style = document.createElement('style');
      style.id = id;
      style.textContent = ${JSON.stringify(CSS_TEXT + fontFaces)};
      (document.head || document.documentElement).appendChild(style);
    }
    markDirections(document, selector);
    const previous = window.__vibehubCursorRtlObserver;
    if (previous) previous.disconnect();
    const observer = new MutationObserver((records) => refreshDirections(records, selector));
    observer.observe(document, { childList: true, subtree: true, characterData: true });
    window.__vibehubCursorRtlObserver = observer;
  })();`;
}
