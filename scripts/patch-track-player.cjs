'use strict';

const fs = require('node:fs');
const path = require('node:path');

const musicModulePath = path.join(
  __dirname,
  '..',
  'node_modules',
  'react-native-track-player',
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

let patched = original;
for (const { pattern, replacement } of replacements) {
  const matches = [...patched.matchAll(pattern)];
  if (matches.length === 1) {
    patched = patched.replace(pattern, replacement);
  } else if (matches.length !== 0 || !patched.includes(replacement)) {
    throw new Error(`Unexpected react-native-track-player MusicModule.kt contents: ${pattern}`);
  }
}

if (patched !== original) {
  fs.writeFileSync(musicModulePath, patched);
  console.log('Applied react-native-track-player Kotlin nullability fix.');
}
