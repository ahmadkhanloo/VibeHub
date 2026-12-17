// Selectors observed in OpenCode desktop 2.2.5.
import { buildIdempotentStyleSource, buildScopedTextCss } from '../rtl-style.mjs';

export const STYLE_ID = 'vibehub-opencode-rtl-v1';
// The element that holds a typed prompt is a direction root: its own direction
// decides whether start-aligned lines hug the right. Inline code inside it stays
// LTR through its own dir attribute or the isolate guard.
const PROSE_ROOTS = ['[data-component="markdown"]', '[data-slot="user-message-text"]'];
const COMPOSER = '[data-component="composer-editor"][contenteditable="true"]';
// Every direction root hands its direction to what it contains, so code inside
// any of them has to be carved out, not only inside the markdown root.
const GUARD_SELECTORS = [...PROSE_ROOTS, COMPOSER].flatMap((root) => [
  `${root} :is(pre,code,kbd,samp)`,
  `${root} :is(pre,code,kbd,samp) *`,
]);

export const CSS_TEXT = buildScopedTextCss({
  prose: [
    `${PROSE_ROOTS[0]} :is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th)`,
    PROSE_ROOTS[1],
  ],
  composers: [COMPOSER],
  guards: GUARD_SELECTORS,
});

export const DIRECTION_SELECTORS = [
  `${PROSE_ROOTS[0]} :is(p,li,h1,h2,h3,h4,h5,h6,blockquote,td,th)`,
  PROSE_ROOTS[1],
  COMPOSER,
];

export const OBSERVER_KEY = '__vibehubOpenCodeRtlStyleObserver';

export function injectSource(fontFaces = '') {
  return buildIdempotentStyleSource({
    styleId: STYLE_ID,
    css: CSS_TEXT + fontFaces,
    observerKey: OBSERVER_KEY,
    autoDirectionSelector: DIRECTION_SELECTORS.join(','),
  });
}
