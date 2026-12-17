// Shared direction rules for the RTL adapters.
//
// A block is RTL when it holds any RTL letter anywhere, not when it merely opens
// with one: a Persian paragraph that starts with an English word, a label or a
// bullet used to resolve left-to-right and hang on the left.

export const DIRECTION_MARKER = 'data-vh-dir';

export const DIRECTION_ALIGNMENT_CSS = `
:is(h1,h2,h3,h4,h5,h6):dir(rtl){text-align:right!important}
:is(h1,h2,h3,h4,h5,h6):dir(ltr){text-align:left!important}
:is(td,th){text-align:center!important}
:is(td,th) :is(p,li,h1,h2,h3,h4,h5,h6,blockquote,div,span,a,b,strong,em){text-align:center!important}
:is(td,th) :is(h1,h2,h3,h4,h5,h6):dir(rtl){text-align:center!important}
:is(td,th) :is(h1,h2,h3,h4,h5,h6):dir(ltr){text-align:center!important}
`;

function selectorList(values) {
  const list = Array.isArray(values) ? values : typeof values === 'string' ? [values] : [];
  const split = (selector) => {
    const parts = [];
    let depth = 0;
    let current = '';
    for (const character of String(selector)) {
      if (character === '(' || character === '[') depth += 1;
      if (character === ')' || character === ']') depth -= 1;
      if (character === ',' && depth === 0) {
        parts.push(current);
        current = '';
      } else {
        current += character;
      }
    }
    parts.push(current);
    return parts;
  };
  return [...new Set(list.flatMap(split).map((selector) => selector.trim()).filter(Boolean))];
}

/** Build message-alignment rules under app-observed content roots only. */
export function buildScopedDirectionAlignmentCss(contentRoots) {
  const roots = selectorList(contentRoots);
  if (!roots.length) return '';
  const scoped = (selector) => roots.map((root) => `${root} ${selector}`).join(',');
  return `
${scoped(':is(h1,h2,h3,h4,h5,h6):dir(rtl)')}{text-align:right!important}
${scoped(':is(h1,h2,h3,h4,h5,h6):dir(ltr)')}{text-align:left!important}
${scoped(':is(td,th)')}{text-align:center!important}
${scoped(':is(td,th) :is(p,li,h1,h2,h3,h4,h5,h6,blockquote,div,span,a,b,strong,em)')}{text-align:center!important}
${scoped(':is(td,th) :is(h1,h2,h3,h4,h5,h6):dir(rtl)')}{text-align:center!important}
${scoped(':is(td,th) :is(h1,h2,h3,h4,h5,h6):dir(ltr)')}{text-align:center!important}
`;
}

/**
 * An explicit dir value has to outrank the prose rule's `unicode-bidi: plaintext`,
 * which makes the browser resolve direction from the first strong character and
 * ignore the attribute. The marker attribute carries our own decision, so it also
 * outranks app CSS on `direction`.
 */
export function buildDirectionOverrideCss(selectors) {
  const list = selectorList(selectors);
  if (!list.length) return '';
  const withSuffix = (suffix) => list.map((selector) => `${selector}${suffix}`).join(',');
  return [
    `${withSuffix('[dir]')}{unicode-bidi:isolate!important}`,
    `${withSuffix(`[${DIRECTION_MARKER}="rtl"]`)}{direction:rtl!important}`,
    `${withSuffix(`[${DIRECTION_MARKER}="ltr"]`)}{direction:ltr!important}`,
  ].join('\n');
}

/**
 * In-page direction helpers. Interpolated into each adapter's injection source, so
 * it declares plain consts in the surrounding scope.
 */
export function buildDirectionResolverSource() {
  return `const VH_DIR_MARK = ${JSON.stringify(DIRECTION_MARKER)};
  const VH_DIR_SKIP = 'pre,code,kbd,samp,var,output,[data-terminal],[data-diff],[role="terminal"],.monaco-editor,.xterm,[hidden],[aria-hidden="true"]';
  const VH_DIR_RTL = /[\\u0590-\\u08ff]/u;
  const VH_DIR_LTR = /[A-Za-z\\u00c0-\\u02af\\u0370-\\u058f]/u;
  const blockDirection = (element) => {
    if (!element || element.nodeType !== 1 || element.closest(VH_DIR_SKIP)) return null;
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT, {
      acceptNode: (node) => (node.parentElement && node.parentElement.closest(VH_DIR_SKIP))
        ? NodeFilter.FILTER_REJECT
        : NodeFilter.FILTER_ACCEPT,
    });
    let latin = false;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (VH_DIR_RTL.test(node.data)) return 'rtl';
      if (!latin && VH_DIR_LTR.test(node.data)) latin = true;
    }
    return latin ? 'ltr' : null;
  };
  const applyDirection = (element) => {
    if (!element || element.nodeType !== 1) return;
    const current = element.getAttribute('dir');
    const ours = element.hasAttribute(VH_DIR_MARK) && current === element.getAttribute(VH_DIR_MARK);
    if (current && current !== 'auto' && !ours) return;
    const next = blockDirection(element);
    if (!next) return;
    if (current !== next) element.setAttribute('dir', next);
    element.setAttribute(VH_DIR_MARK, next);
  };
  const markDirections = (root, selector) => {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    if (root.nodeType === 1 && root.matches(selector)) applyDirection(root);
    for (const element of root.querySelectorAll(selector)) applyDirection(element);
  };
  const refreshDirections = (records, selector) => {
    const dirty = new Set();
    const addAncestors = (node) => {
      const start = node && node.nodeType === 1 ? node : node && node.parentElement;
      let current = start && start.closest ? start.closest(selector) : null;
      for (let depth = 0; current && depth < 4; depth += 1) {
        dirty.add(current);
        current = current.parentElement ? current.parentElement.closest(selector) : null;
      }
    };
    for (const record of records) {
      if (record.type === 'characterData') addAncestors(record.target);
      for (const node of record.addedNodes) {
        if (node.nodeType === 1) markDirections(node, selector);
        addAncestors(node);
      }
    }
    for (const element of dirty) applyDirection(element);
  };`;
}

/**
 * Self-contained observer for adapters that ship their own injection source.
 * `retireKeys` disconnects observers an earlier installer left behind.
 */
export function buildDirectionObserverScript({ selector, observerKey, retireKeys = [] }) {
  const selectors = selectorList(selector);
  if (!selectors.length) throw new TypeError('selector is required');
  if (typeof observerKey !== 'string' || !observerKey.trim()) throw new TypeError('observerKey is required');
  return `(() => {
  const SELECTOR = ${JSON.stringify(selectors.join(','))};
  const KEY = ${JSON.stringify(observerKey)};
  const RETIRE = ${JSON.stringify(retireKeys)};
  ${buildDirectionResolverSource()}
  for (const key of RETIRE) {
    const legacy = window[key];
    if (legacy && typeof legacy.disconnect === 'function') legacy.disconnect();
    try { delete window[key]; } catch {}
  }
  const previous = window[KEY];
  if (previous && typeof previous.disconnect === 'function') previous.disconnect();
  markDirections(document, SELECTOR);
  const observer = new MutationObserver((records) => refreshDirections(records, SELECTOR));
  observer.observe(document.documentElement || document, { childList: true, subtree: true, characterData: true });
  window[KEY] = observer;
})();`;
}
