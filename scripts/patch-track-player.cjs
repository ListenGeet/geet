'use strict';

const fs = require('node:fs');
const path = require('node:path');

const trackPlayerPath = path.join(__dirname, '..', 'node_modules', 'react-native-track-player');
const musicModulePath = path.join(
  trackPlayerPath,
  'android',
  'src',
  'main',
  'java',
  'com',
  'doublesymmetry',
  'trackplayer',
  'module',
  'MusicModule.kt',
);
const musicServicePath = path.join(
  trackPlayerPath,
  'android',
  'src',
  'main',
  'java',
  'com',
  'doublesymmetry',
  'trackplayer',
  'service',
  'MusicService.kt',
);
if (!fs.existsSync(trackPlayerPath)) {
  console.log('Skipping react-native-track-player Android patch: package is not installed.');
  process.exit(0);
}
const original = fs.readFileSync(musicModulePath, 'utf8');
const replacements = [
  {
    pattern:
      /callback\.resolve\(Arguments\.fromBundle\(musicService\.tracks\[index\]\.originalItem\)\)/g,
    replacement:
      'callback.resolve(musicService.tracks[index].originalItem?.let { Arguments.fromBundle(it) })',
  },
  {
    pattern:
      /else Arguments\.fromBundle\(\s*musicService\.tracks\[musicService\.getCurrentTrackIndex\(\)\]\.originalItem\s*\)/g,
    replacement:
      'else musicService.tracks[musicService.getCurrentTrackIndex()].originalItem?.let { Arguments.fromBundle(it) }',
  },
];

function findMatchingBrace(source, openIndex) {
  let depth = 0;
  let state = 'code';
  for (let i = openIndex; i < source.length; i += 1) {
    const current = source[i];
    const next = source[i + 1];
    if (state === 'line-comment') {
      if (current === '\n') state = 'code';
    } else if (state === 'block-comment') {
      if (current === '*' && next === '/') {
        state = 'code';
        i += 1;
      }
    } else if (state === 'string') {
      if (current === '\\') {
        i += 1;
      } else if (current === '"') {
        state = 'code';
      }
    } else if (state === 'raw-string') {
      if (current === '"' && source.slice(i, i + 3) === '"""') {
        state = 'code';
        i += 2;
      }
    } else if (state === 'char') {
      if (current === '\\') {
        i += 1;
      } else if (current === "'") {
        state = 'code';
      }
    } else if (current === '/' && next === '/') {
      state = 'line-comment';
      i += 1;
    } else if (current === '/' && next === '*') {
      state = 'block-comment';
      i += 1;
    } else if (current === '"' && source.slice(i, i + 3) === '"""') {
      state = 'raw-string';
      i += 2;
    } else if (current === '"') {
      state = 'string';
    } else if (current === "'") {
      state = 'char';
    } else if (current === '{') {
      depth += 1;
    } else if (current === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error('Unmatched coroutine body in react-native-track-player MusicModule.kt');
}

let patched = original;
for (const { pattern, replacement } of replacements) {
  const matches = [...patched.matchAll(pattern)];
  if (matches.length === 1) {
    patched = patched.replace(pattern, replacement);
  } else if (matches.length !== 0 || !patched.includes(replacement)) {
    throw new Error(`Unexpected react-native-track-player MusicModule.kt contents: ${pattern}`);
  }
}

const asyncMethodPattern = /\)\s*=\s*scope\.launch\s*\{/g;
const asyncMethods = [...patched.matchAll(asyncMethodPattern)];
if (asyncMethods.length) {
  for (const match of asyncMethods.reverse()) {
    const launchIndex = patched.indexOf('scope.launch', match.index);
    const openIndex = patched.indexOf('{', launchIndex);
    const closeIndex = findMatchingBrace(patched, openIndex);
    patched = `${patched.slice(0, closeIndex + 1)}.let { Unit }${patched.slice(closeIndex + 1)}`;
    patched = `${patched.slice(0, match.index + 1)}: Unit${patched.slice(match.index + 1)}`;
  }
} else {
  const methods = patched.match(/\)\s*:\s*Unit\s*=\s*scope\.launch\s*\{/g) ?? [];
  const wrappers = patched.match(/\.let\s*\{\s*Unit\s*\}/g) ?? [];
  if (!methods.length || methods.length !== wrappers.length) {
    throw new Error('Unexpected react-native-track-player async method declarations.');
  }
}

if (patched !== original) {
  fs.writeFileSync(musicModulePath, patched);
  console.log('Applied react-native-track-player Android bridge compatibility fixes.');
}

const originalService = fs.readFileSync(musicServicePath, 'utf8');
const legacyReactContext = /reactNativeHost\.reactInstanceManager\.currentReactContext/g;
const serviceReferences = [...originalService.matchAll(legacyReactContext)];
const currentContextCalls = [...originalService.matchAll(/^[ \t]*currentReactContext[ \t]*$/gm)];
let patchedService = originalService;

if (serviceReferences.length === 2 && currentContextCalls.length === 0) {
  const serviceAnchor = '    private var compactCapabilities: List<Capability> = emptyList()';
  const argumentsImport = 'import com.facebook.react.bridge.Arguments';
  if (!originalService.includes(serviceAnchor)) {
    throw new Error('Unexpected react-native-track-player MusicService.kt contents.');
  }
  if (!originalService.includes(argumentsImport)) {
    throw new Error('Unexpected react-native-track-player MusicService.kt imports.');
  }
  patchedService = originalService.replace(legacyReactContext, 'currentReactContext');
  patchedService = patchedService.replace(
    argumentsImport,
    `${argumentsImport}\nimport com.facebook.react.bridge.ReactContext`,
  );
  patchedService = patchedService.replace(
    serviceAnchor,
    `${serviceAnchor}

    private val currentReactContext: ReactContext?
        get() {
            val host = reactHost
            return if (host != null) host.currentReactContext
            else reactNativeHost.reactInstanceManager.currentReactContext
        }`,
  );
} else if (serviceReferences.length === 1 && currentContextCalls.length === 2) {
  const argumentsImport = 'import com.facebook.react.bridge.Arguments';
  if (!patchedService.includes('import com.facebook.react.bridge.ReactContext')) {
    if (!patchedService.includes(argumentsImport)) {
      throw new Error('Unexpected react-native-track-player MusicService.kt imports.');
    }
    patchedService = patchedService.replace(
      argumentsImport,
      `${argumentsImport}\nimport com.facebook.react.bridge.ReactContext`,
    );
  }
  patchedService = patchedService.replace(
    'private val currentReactContext\n        get()',
    'private val currentReactContext: ReactContext?\n        get()',
  );
  if (!patchedService.includes('private val currentReactContext: ReactContext?')) {
    throw new Error('Unexpected react-native-track-player MusicService.kt context property.');
  }
} else {
  throw new Error('Unexpected react-native-track-player MusicService.kt contents.');
}

if (patchedService !== originalService) {
  fs.writeFileSync(musicServicePath, patchedService);
  console.log('Patched react-native-track-player to use ReactHost for Android service events.');
}
