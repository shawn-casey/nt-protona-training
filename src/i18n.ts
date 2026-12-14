// English and Japanese. The language is one module-level value; the app root is keyed by it, so
// switching remounts every page and all text is read again in the new language.
// Same approach as the Nakamura-Tome Learning Center.
import { useSyncExternalStore } from 'react';

export type Lang = 'en' | 'ja';

/** A piece of text in both languages. */
export interface T {
  en: string;
  ja: string;
}

export const L = (en: string, ja: string): T => ({ en, ja });

const KEY = 'protona-training.lang';

function detect(): Lang {
  try {
    const q = new URLSearchParams(window.location.search).get('lang');
    if (q === 'en' || q === 'ja') return q;
  } catch {
    /* no address */
  }
  try {
    const saved = window.localStorage.getItem(KEY);
    if (saved === 'en' || saved === 'ja') return saved;
  } catch {
    /* storage blocked */
  }
  try {
    if ((navigator.language || '').toLowerCase().startsWith('ja')) return 'ja';
  } catch {
    /* ignore */
  }
  return 'en';
}

let current: Lang = typeof window === 'undefined' ? 'en' : detect();
const listeners = new Set<() => void>();

export const getLang = (): Lang => current;
export const isJa = (): boolean => current === 'ja';

export function setLang(next: Lang) {
  if (next === current) return;
  current = next;
  try {
    window.localStorage.setItem(KEY, next);
  } catch {
    /* storage blocked: the choice lasts until the page closes */
  }
  applyDocumentLang();
  listeners.forEach((f) => f());
}

export function applyDocumentLang() {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = current;
}

export function useLang(): Lang {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => current,
    () => current,
  );
}

/** Pick the current language's version of a bilingual value. Plain strings pass through. */
export function tr(x: T | string): string;
export function tr(x: T | string | undefined): string | undefined;
export function tr(x: T | string | undefined): string | undefined {
  if (x === undefined || typeof x === 'string') return x;
  return x[current];
}

/** Inline text in both languages: t('Lessons', 'レッスン'). Works for JSX too. */
export function t<V>(en: V, ja: V): V {
  return current === 'ja' ? ja : en;
}
