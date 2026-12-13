import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { colors } from '@geet/shared';
import { describe, expect, it } from 'vitest';

const css = readFileSync(
  resolve(process.cwd(), '../../packages/config/design-tokens.css'),
  'utf8',
).toLowerCase();

const readGlobalsCss = () => {
  const globalsPath = resolve(process.cwd(), 'src/styles/globals.css');
  return readFileSync(globalsPath, 'utf8')
    .replace(/@import\s+["']([^"']+)["'];/g, (_, importPath: string) =>
      readFileSync(resolve(globalsPath, '..', importPath), 'utf8'),
    )
    .toLowerCase();
};

describe('design tokens', () => {
  it('loads design tokens before the app styles', () => {
    const layout = readFileSync(resolve(process.cwd(), 'src/app/layout.tsx'), 'utf8');
    expect(layout.indexOf("import '../styles/tokens.css';")).toBeLessThan(
      layout.indexOf("import '../styles/globals.css';"),
    );
  });

  it.each([
    ['globals.css', 'src/styles/globals.css'],
    ['admin.css', 'src/styles/admin.css'],
  ])('%s preserves source order', (_name, stylesheetPath) => {
    const stylesheet = readFileSync(resolve(process.cwd(), stylesheetPath), 'utf8');
    const fragmentNumbers = [...stylesheet.matchAll(/\/(\d+)-[^/]+\.css/g)].map(([, number]) =>
      Number(number),
    );

    expect(fragmentNumbers).not.toHaveLength(0);
    expect(fragmentNumbers).toEqual([...fragmentNumbers].sort((a, b) => a - b));
  });

  it.each(Object.values(colors))('tokens.css has %s from doc 01', (hex) => {
    expect(css).toContain(hex.toLowerCase());
  });
  it('has no gradient, blur or green', () => {
    const all = [css, readGlobalsCss()].join('\n');
    expect(all).not.toMatch(/gradient|blur\(|backdrop-filter|#1ed760/);
  });
});

describe('illustrations', () => {
  it.each(['offline', 'error', 'no-downloads', 'no-results'])(
    '%s.svg has no glow or gradient',
    (name) => {
      const svg = readFileSync(
        resolve(process.cwd(), `../../apps/cdn-assets/public/illustrations/${name}.svg`),
        'utf8',
      );
      expect(svg).not.toMatch(/Gradient|glow/i);
    },
  );
});
