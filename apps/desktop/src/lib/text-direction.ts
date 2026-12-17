/** Resolve user-facing text explicitly; technical values should set LTR directly. */
export function textDirection(value: string, fallback: 'ltr' | 'rtl' = document.documentElement.dir === 'rtl' ? 'rtl' : 'ltr'): 'ltr' | 'rtl' {
  if (/[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufeff]/u.test(value)) return 'rtl';
  if (/\p{L}/u.test(value)) return 'ltr';
  return fallback;
}
