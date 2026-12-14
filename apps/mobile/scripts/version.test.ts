import { describe, expect, it } from 'vitest';
import { applyBump, checkTag, compare, nextVersion, readVersion } from './version.mjs';

const config = `const config = {};\nconst VERSION = '0.1.0';\nconst VERSION_CODE = 7;\n`;

describe('release version helpers', () => {
  it('reads both numbers from app.config.ts', () => {
    expect(readVersion(config)).toEqual({ version: '0.1.0', versionCode: 7 });
  });
  it('bumps patch, minor, major and always increments versionCode by one', () => {
    expect(applyBump(config, 'patch')).toMatchObject({ version: '0.1.1', versionCode: 8 });
    expect(applyBump(config, 'minor')).toMatchObject({ version: '0.2.0', versionCode: 8 });
    expect(applyBump(config, 'major')).toMatchObject({ version: '1.0.0', versionCode: 8 });
  });
  it('writes the new numbers back into the file text and nothing else', () => {
    const next = applyBump(config, '1.4.2').source;
    expect(next).toContain("const VERSION = '1.4.2';");
    expect(next).toContain('const VERSION_CODE = 8;');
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
  it('tag check: v + VERSION or fail', () => {
    expect(checkTag(config, 'v0.1.0')).toBe('0.1.0');
    expect(() => checkTag(config, 'v0.1.1')).toThrow(/does not match/);
    expect(() => checkTag(config, '0.1.0')).toThrow(/does not match/);
  });
});
