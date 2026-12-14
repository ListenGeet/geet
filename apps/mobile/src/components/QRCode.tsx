import { useMemo } from 'react';
import Svg, { Rect } from 'react-native-svg';
import { create } from 'qrcode/lib/core/qrcode';

/**
 * QR code drawn as SVG (no native module). `qrcode/lib/core/qrcode` is the pure-JS encoder; the
 * package root would pull in Node's fs and stream, which Metro cannot bundle.
 * White modules on a black card would not scan on most phones, so it is black on white.
 */
export function QRCode({ value, size = 168 }: { value: string; size?: number }) {
  const runs = useMemo(() => {
    const { modules } = create(value, { errorCorrectionLevel: 'M' });
    const n = modules.size;
    const out: { x: number; y: number; w: number }[] = [];
    for (let y = 0; y < n; y++) {
      let x = 0;
      while (x < n) {
        if (!modules.data[y * n + x]) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < n && modules.data[y * n + x + w]) w++;
        out.push({ x, y, w });
        x += w;
      }
    }
    return { n, out };
  }, [value]);
  const quiet = 2;
  const total = runs.n + quiet * 2;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${total} ${total}`} accessibilityLabel="QR code">
      <Rect width={total} height={total} fill="#ffffff" />
      {runs.out.map((r) => (
        <Rect
          key={`${r.x}-${r.y}`}
          x={r.x + quiet}
          y={r.y + quiet}
          width={r.w}
          height={1}
          fill="#000000"
        />
      ))}
    </Svg>
  );
}
