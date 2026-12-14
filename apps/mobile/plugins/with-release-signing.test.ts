import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { SIGNING_MARKER, applyReleaseSigning } from './with-release-signing';

// A real `android/app/build.gradle` produced by `expo prebuild` on Expo SDK 58.
const template = readFileSync(path.join(__dirname, '__fixtures__/build.gradle.expo58'), 'utf8');

describe('applyReleaseSigning', () => {
  const out = applyReleaseSigning(template);

  it('adds a release signing config that reads the keystore and the three env vars', () => {
    expect(out).toContain("storeFile file('geet.keystore')");
    expect(out).toContain("System.getenv('GEET_KEYSTORE_PASSWORD')");
    expect(out).toContain("System.getenv('GEET_KEY_ALIAS')");
    expect(out).toContain("System.getenv('GEET_KEY_PASSWORD')");
  });

  it('keeps the debug config and signs debug builds with it', () => {
    expect(out).toMatch(/debug\s*\{\s*storeFile file\('debug\.keystore'\)/);
    expect(out).toMatch(/buildTypes\s*\{\s*debug\s*\{\s*signingConfig signingConfigs\.debug/);
  });

  it('points only the release build type at the release config', () => {
    const types = out.slice(out.indexOf('buildTypes {'));
    const release = types.slice(types.indexOf('release {'));
    expect(release.slice(0, release.indexOf('proguardFiles'))).toContain(
      'signingConfig signingConfigs.release',
    );
    expect(release.slice(0, release.indexOf('proguardFiles'))).not.toContain(
      'signingConfigs.debug',
    );
    expect((out.match(/signingConfig signingConfigs\.debug/g) ?? []).length).toBe(1);
  });

  it('refuses a release build with missing signing inputs', () => {
    expect(out).toContain('gradle.taskGraph.whenReady');
    expect(out).toContain('Release signing is not configured. Missing:');
  });

  it('is idempotent', () => {
    expect(applyReleaseSigning(out)).toBe(out);
    expect(out.split(SIGNING_MARKER).length - 1).toBe(
      applyReleaseSigning(out).split(SIGNING_MARKER).length - 1,
    );
  });

  it('leaves braces balanced', () => {
    const count = (s: string, c: string) => s.split(c).length - 1;
    expect(count(out, '{')).toBe(count(out, '}'));
  });

  it('throws when the template changes shape instead of silently shipping a debug-signed build', () => {
    expect(() => applyReleaseSigning('android { }')).toThrow(/signingConfigs/);
    expect(() =>
      applyReleaseSigning(
        'android {\n signingConfigs { debug { } }\n buildTypes { release { minifyEnabled true } }\n}',
      ),
    ).toThrow(/signingConfigs\.debug/);
  });
});
