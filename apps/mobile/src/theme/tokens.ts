/** Design tokens ported from packages/config/design-tokens.css (docs/01). Dark only; yellow is the only accent. */
export const colors = {
  bg: '#000000',
  surface: '#181818',
  raised: '#242424',
  line: '#2a2a2a',
  lineStrong: '#3a3a3a',
  text: '#ffffff',
  text2: '#b3b3b3',
  text3: '#6b6b6b',
  accent: '#ffdc00',
  accentPress: '#e6c600',
  accentSoft: '#ffe94d',
  accentTint: 'rgba(255, 220, 0, 0.14)',
  onAccent: '#000000',
  midnight: '#0b1226',
  plum: '#3b2f4a',
  plumDeep: '#150f1d',
  danger: '#ff8a5c',
  scrim: 'rgba(0, 0, 0, 0.6)',
  outline: 'rgba(255, 255, 255, 0.4)',
} as const;

export const radii = {
  pill: 999,
  cover: 6,
  input: 10,
  sheet: 20,
  menu: 10,
  toast: 8,
} as const;

/** 4 pt base grid. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;

export const layout = {
  gutter: 16,
  topBar: 56,
  tabBar: 56,
  miniPlayer: 64,
  jamStrip: 36,
  minTouch: 44,
  offlineStrip: 28,
} as const;

/** Motion durations in ms (doc 01). Sheets use cubic-bezier(.2,.8,.2,1). */
export const motion = {
  state: 120,
  press: 90,
  sheet: 240,
  expand: 280,
  equalizerLoop: 900,
  skeletonPulse: 1200,
  toast: 4000,
  sheetBezier: [0.2, 0.8, 0.2, 1] as const,
} as const;

/** Eight plum/midnight duotones for cover fallbacks, chosen by hashing the title (doc 01). */
export const coverDuotones: readonly (readonly [string, string])[] = [
  ['#3b2f4a', '#150f1d'],
  ['#0b1226', '#3b2f4a'],
  ['#150f1d', '#0b1226'],
  ['#3b2f4a', '#0b1226'],
  ['#2a2140', '#150f1d'],
  ['#0b1226', '#1d2a4a'],
  ['#4a3a5c', '#150f1d'],
  ['#150f1d', '#3b2f4a'],
];
