/**
 * Release version helpers. `app.config.ts` is the single source of truth:
 *
 *   const VERSION = '0.1.0';     // shown to people ("versionName")
 *   const VERSION_CODE = 1;      // Android's integer; must go up on every release, never reused
 *
 * Pure functions here, a thin CLI in bump-version.mjs.
 */
const VERSION_RE = /^(\s*const VERSION = ')(\d+\.\d+\.\d+)(';)/m;
const CODE_RE = /^(\s*const VERSION_CODE = )(\d+)(;)/m;

export function readVersion(source) {
  const v = VERSION_RE.exec(source);
  const c = CODE_RE.exec(source);
  if (!v || !c)
    throw new Error(
      "app.config.ts must declare `const VERSION = 'x.y.z';` and `const VERSION_CODE = n;`",
    );
  return { version: v[2], versionCode: Number(c[2]) };
}

export function nextVersion(current, bump) {
  if (/^\d+\.\d+\.\d+$/.test(bump)) {
    if (compare(bump, current) <= 0)
      throw new Error(`New version ${bump} must be higher than ${current}`);
    return bump;
  }
  const [maj, min, pat] = current.split('.').map(Number);
  if (bump === 'major') return `${maj + 1}.0.0`;
  if (bump === 'minor') return `${maj}.${min + 1}.0`;
  if (bump === 'patch') return `${maj}.${min}.${pat + 1}`;
  throw new Error('Use: patch | minor | major | x.y.z');
}

export function compare(a, b) {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if (pa[i] !== pb[i]) return pa[i] - pb[i];
  return 0;
}

/** Returns the new file text with VERSION bumped and VERSION_CODE + 1. */
export function applyBump(source, bump) {
  const { version, versionCode } = readVersion(source);
  const next = nextVersion(version, bump);
  return {
    source: source.replace(VERSION_RE, `$1${next}$3`).replace(CODE_RE, `$1${versionCode + 1}$3`),
    version: next,
    versionCode: versionCode + 1,
  };
}

/** A tag `v1.2.3` must match VERSION exactly, or the release would ship a mislabelled build. */
export function checkTag(source, tag) {
  const { version } = readVersion(source);
  if (tag !== `v${version}`)
    throw new Error(
      `Tag ${tag} does not match app.config.ts VERSION ${version} (expected v${version}).`,
    );
  return version;
}
