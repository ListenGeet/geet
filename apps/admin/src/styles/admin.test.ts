import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('admin.css', () => {
  it('preserves source order', () => {
    const css = readFileSync(resolve(process.cwd(), 'src/styles/admin.css'), 'utf8');
    const numbers = [...css.matchAll(/\/(\d+)-[^/]+\.css/g)].map(([, n]) => Number(n));
    expect(numbers).not.toHaveLength(0);
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
  });
});
