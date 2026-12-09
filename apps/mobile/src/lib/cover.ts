import { coverDuotones } from '@/theme/tokens';

/** Stable 32-bit string hash (FNV-1a). */
export function hashString(value: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < value.length; i++) {
    h ^= value.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Picks one of the 8 duotones from the title so uncovered songs do not look like one tile. */
export function duotoneFor(title: string): readonly [string, string] {
  return coverDuotones[hashString(title) % coverDuotones.length] ?? coverDuotones[0]!;
}
