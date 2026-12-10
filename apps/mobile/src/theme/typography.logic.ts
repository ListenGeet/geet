/** Pure type-scale and script logic (no asset requires) so it can be unit tested. */
import type { TextStyle } from 'react-native';

export type Variant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'rowTitle'
  | 'body'
  | 'meta'
  | 'caption'
  | 'button'
  | 'tab';

interface Spec {
  family: 'Outfit' | 'Inter';
  weight: 400 | 500 | 600 | 700 | 800;
  size: number;
  line: number;
  upper?: boolean;
  tracking?: number;
}

/** Mobile column of the doc 01 type scale. */
export const scale: Record<Variant, Spec> = {
  display: { family: 'Outfit', weight: 800, size: 32, line: 38, tracking: -0.64 },
  h1: { family: 'Outfit', weight: 700, size: 26, line: 32 },
  h2: { family: 'Outfit', weight: 700, size: 20, line: 26 },
  rowTitle: { family: 'Inter', weight: 600, size: 15, line: 20 },
  body: { family: 'Inter', weight: 400, size: 15, line: 22 },
  meta: { family: 'Inter', weight: 400, size: 13, line: 18 },
  caption: { family: 'Inter', weight: 600, size: 11, line: 14, upper: true, tracking: 0.66 },
  button: { family: 'Inter', weight: 600, size: 15, line: 20 },
  tab: { family: 'Inter', weight: 600, size: 10, line: 12 },
};

export type Script = 'latin' | 'gurmukhi' | 'devanagari';

const GURMUKHI = /[\u0a00-\u0a7f]/u;
const DEVANAGARI = /[\u0900-\u097f]/u;

/** Gurmukhi and Devanagari win over Latin when the text contains them (doc 01: "used automatically"). */
export function detectScript(text: string): Script {
  if (GURMUKHI.test(text)) return 'gurmukhi';
  if (DEVANAGARI.test(text)) return 'devanagari';
  return 'latin';
}

const snap = (w: number): 400 | 600 => (w >= 500 ? 600 : 400);

/**
 * Resolves the style for a variant and the text it will show.
 * Indic rules (doc 01): line height +0.1, no negative letter spacing, never uppercase.
 */
export function textStyle(variant: Variant, sample: string): TextStyle {
  const spec = scale[variant];
  const script = detectScript(sample);
  if (script === 'latin') {
    const outfit = spec.family === 'Outfit';
    return {
      fontFamily: `${spec.family}-${outfit ? (spec.weight === 800 ? 800 : 700) : spec.weight}`,
      fontSize: spec.size,
      lineHeight: spec.line,
      letterSpacing: spec.tracking ?? 0,
    };
  }
  const noto = script === 'gurmukhi' ? 'NotoSansGurmukhi' : 'NotoSansDevanagari';
  return {
    fontFamily: `${noto}-${snap(spec.weight)}`,
    fontSize: spec.size,
    lineHeight: Math.round(spec.line * 1.1 * 10) / 10,
    letterSpacing: 0,
  };
}

/** Latin-only kicker text may be uppercased; Indic text never is. */
export function shouldUppercase(variant: Variant, sample: string): boolean {
  return !!scale[variant].upper && detectScript(sample) === 'latin';
}
