/**
 * Someday color system. Warm, playful palette with full light/dark support.
 * Every color must exist in both modes — components only reference `ThemeColor` keys.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#2D2A26',
    textSecondary: '#8A8177',
    textOnPrimary: '#FFFFFF',
    background: '#FFFBF5',
    backgroundElement: '#F6EEE3',
    backgroundSelected: '#EFE3D2',
    card: '#FFFFFF',
    border: '#EADFCE',
    primary: '#E8663C',
    primaryMuted: '#FFE1D6',
    success: '#3FA37C',
    successMuted: '#DDF2E9',
    warning: '#D9930D',
    warningMuted: '#FBEECE',
    danger: '#D64545',
    dangerMuted: '#F9DEDE',
  },
  dark: {
    text: '#F5EFE8',
    textSecondary: '#A89F94',
    textOnPrimary: '#FFFFFF',
    background: '#1C1917',
    backgroundElement: '#292420',
    backgroundSelected: '#363029',
    card: '#242019',
    border: '#3A332B',
    primary: '#FF8A5C',
    primaryMuted: '#4A2E22',
    success: '#58C79A',
    successMuted: '#1F3A30',
    warning: '#E5B04E',
    warningMuted: '#3D3320',
    danger: '#E06C6C',
    dangerMuted: '#432727',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  small: 8,
  medium: 12,
  large: 20,
  pill: 999,
} as const;

export const MaxContentWidth = 800;
