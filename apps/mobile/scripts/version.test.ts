import { describe, expect, it } from 'vitest';
import { applyBump, compare, nextVersion, readVersion } from './version.mjs';

const config = `const config = {};\nconst VERSION = '0.1.0';\n`;

describe('native release version helpers', () => {
  it('reads VERSION from app.config.ts', () => {
    expect(readVersion(config)).toEqual({ version: '0.1.0' });
  });
  it('bumps patch, minor, and major versions', () => {
    expect(applyBump(config, 'patch')).toMatchObject({ version: '0.1.1' });
    expect(applyBump(config, 'minor')).toMatchObject({ version: '0.2.0' });
    expect(applyBump(config, 'major')).toMatchObject({ version: '1.0.0' });
  });
  it('writes only the new VERSION back into the file text', () => {
    const next = applyBump(config, '1.4.2').source;
    expect(next).toContain("const VERSION = '1.4.2';");
    expect(next.split('\n')[0]).toBe('const config = {};');
  });
  it('refuses a version that is not higher', () => {
    expect(() => nextVersion('1.2.3', '1.2.3')).toThrow(/higher/);
    expect(() => nextVersion('1.2.3', '1.2.0')).toThrow(/higher/);
    expect(compare('1.10.0', '1.9.0')).toBeGreaterThan(0);
  });
  it('rejects nonsense and files without the constants', () => {
    expect(() => nextVersion('1.0.0', 'banana')).toThrow();
    expect(() => readVersion('const x = 1;')).toThrow(/VERSION/);
  });
});
