import type { es } from './es';

/**
 * English strings — Phase 2. Must mirror the shape of `es`.
 * Marked Partial-deep on purpose: missing keys fall back to Spanish at runtime.
 */
type DeepPartial<T> = { [K in keyof T]?: DeepPartial<T[K]> };

export const en: DeepPartial<typeof es> = {
  common: {
    appName: 'Someday',
  },
};
