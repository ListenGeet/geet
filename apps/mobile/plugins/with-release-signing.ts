import { withAppBuildGradle, type ConfigPlugin } from 'expo/config-plugins';

/** Pure text patch for `android/app/build.gradle` (no Expo imports so it is unit tested under Node).
 *
 * `expo prebuild` regenerates `android/` on every run, and the template signs the `release` build
 * type with the **debug** keystore ("Caution! In production, you need to generate your own"). So a
 * release APK built without this patch would install, but be signed with a public debug key and
 * could never be updated by a properly signed build. The patch:
 *
 *   1. adds a `release` signing config reading the keystore from `android/app/geet.keystore`
 *      and the passwords and alias from GEET_KEYSTORE_PASSWORD, GEET_KEY_ALIAS, GEET_KEY_PASSWORD;
 *   2. points the `release` build type at it;
 *   3. fails the build when a release task is requested and any of those are missing, instead of
 *      silently producing an unsigned or debug-signed APK.
 *
 * It is idempotent, and it throws (so CI fails loudly) when the template changes shape.
 */
export const SIGNING_MARKER = '// geet-release-signing';

const RELEASE_SIGNING_CONFIG = `
        release {
            ${SIGNING_MARKER}: the keystore is decoded to android/app/geet.keystore by CI.
            storeFile file('geet.keystore')
            storePassword System.getenv('GEET_KEYSTORE_PASSWORD')
            keyAlias System.getenv('GEET_KEY_ALIAS')
            keyPassword System.getenv('GEET_KEY_PASSWORD')
        }`;

const RELEASE_GUARD = `
${SIGNING_MARKER}: refuse to build a release without the signing inputs.
gradle.taskGraph.whenReady { graph ->
    def releaseRequested = graph.allTasks.any { task ->
        def name = task.name.toLowerCase()
        name.contains('release') && (name.startsWith('assemble') || name.startsWith('bundle') || name.startsWith('package'))
    }
    if (releaseRequested) {
        def missing = ['GEET_KEYSTORE_PASSWORD', 'GEET_KEY_ALIAS', 'GEET_KEY_PASSWORD'].findAll { !System.getenv(it) }
        if (!file('geet.keystore').exists()) missing << 'android/app/geet.keystore'
        if (!missing.isEmpty()) {
            throw new GradleException('Release signing is not configured. Missing: ' + missing.join(', '))
        }
    }
}
`;

/** Index of the "}" that closes the "{" at `open`. */
function matchBrace(src: string, open: number): number {
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    const c = src[i];
    if (c === '{') depth++;
    else if (c === '}' && --depth === 0) return i;
  }
  throw new Error('with-release-signing: unbalanced braces in build.gradle');
}

function blockStart(src: string, header: RegExp, from = 0): { open: number; close: number } {
  const slice = src.slice(from);
  const m = header.exec(slice);
  if (!m)
    throw new Error(
      `with-release-signing: ${header} not found in build.gradle (Expo template changed?)`,
    );
  const open = from + m.index + m[0].length - 1;
  return { open, close: matchBrace(src, open) };
}

export function applyReleaseSigning(src: string): string {
  if (src.includes(SIGNING_MARKER)) return src; // already patched

  // 1. add `release { ... }` inside `signingConfigs { ... }`
  const signing = blockStart(src, /signingConfigs\s*\{/);
  let out =
    src.slice(0, signing.close) + RELEASE_SIGNING_CONFIG + '\n    ' + src.slice(signing.close);

  // 2. the release build type must use it
  const types = blockStart(out, /buildTypes\s*\{/);
  const release = blockStart(out, /\brelease\s*\{/, types.open);
  const body = out.slice(release.open, release.close);
  if (!/signingConfig\s+signingConfigs\.debug/.test(body))
    throw new Error(
      'with-release-signing: release build type does not use signingConfigs.debug (template changed?)',
    );
  out =
    out.slice(0, release.open) +
    body.replace(/signingConfig\s+signingConfigs\.debug/, 'signingConfig signingConfigs.release') +
    out.slice(release.close);

  // 3. guard at the end of the file
  return out.replace(/\s*$/, '\n') + RELEASE_GUARD;
}

/**
 * Local Expo config plugin: signs the release build with our own keystore.
 * Registered in app.config.ts. Kept in one file because Expo loads this plugin without a TypeScript
 * resolver for nested imports (the pure patch above is unit tested from with-release-signing.test.ts).
 */
const withReleaseSigning: ConfigPlugin = (config) =>
  withAppBuildGradle(config, (c) => {
    if (c.modResults.language !== 'groovy')
      throw new Error('with-release-signing: expected a Groovy build.gradle');
    c.modResults.contents = applyReleaseSigning(c.modResults.contents);
    return c;
  });

export default withReleaseSigning;
