/**
 * Minimal typed i18n. Spanish is the active locale; English can be enabled in
 * Phase 2 by wiring `expo-localization` (or a user setting) into `setLocale`.
 *
 * Usage: t('groups.create') or t('groups.inviteMessage', { name, link }).
 */
import { en } from './en';
import { es } from './es';

type Dict = typeof es;
type Locale = 'es' | 'en';

// Builds the union of dot-separated key paths: 'common.ok' | 'auth.email' | …
type Leaves<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Leaves<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

export type TranslationKey = Leaves<Dict>;

let currentLocale: Locale = 'es';

export function setLocale(locale: Locale) {
  currentLocale = locale;
}

export function getLocale(): Locale {
  return currentLocale;
}

function resolve(dict: object, path: string): string | undefined {
  let node: unknown = dict;
  for (const part of path.split('.')) {
    if (typeof node !== 'object' || node === null) return undefined;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : undefined;
}

export function t(key: TranslationKey, params?: Record<string, string | number>): string {
  const primary = currentLocale === 'es' ? es : en;
  let text = resolve(primary, key) ?? resolve(es, key) ?? key;
  if (params) {
    for (const [name, value] of Object.entries(params)) {
      text = text.replaceAll(`{{${name}}}`, String(value));
    }
  }
  return text;
}
