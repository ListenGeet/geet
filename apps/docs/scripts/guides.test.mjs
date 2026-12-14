import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const docsDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../content/docs');
const meta = JSON.parse(readFileSync(path.join(docsDir, 'meta.json'), 'utf8'));

test('new how-to pages are listed in docs navigation', () => {
  for (const slug of [
    'offline-listening',
    'search-and-discovery',
    'sharing-and-reporting',
    'uploads',
    'android-app',
  ]) {
    assert.ok(meta.pages.includes(slug), `${slug} is missing from meta.json`);
    assert.doesNotThrow(() => readFileSync(path.join(docsDir, `${slug}.mdx`), 'utf8'));
  }
});

test('guides include the requested user actions', () => {
  const sections = [
    ['index.mdx', 'Sign up on Android', 'Sign in on Android'],
    ['account-privacy.mdx', 'Change your username', 'Delete your account'],
    ['playlists.mdx', 'Create a playlist', 'Add a song', 'Share a playlist'],
    ['offline-listening.mdx', 'Save a song for offline listening'],
    ['social.mdx', 'Add a friend', 'Start a chat'],
    ['listening-sessions.mdx', 'Start a jam', 'Join a jam'],
    ['search-and-discovery.mdx', 'Search for music', 'Browse by language', 'Ask Geet'],
    ['sharing-and-reporting.mdx', 'Share a song', 'Report a song'],
    ['uploads.mdx', 'Upload from Android', 'Upload from the web'],
    ['android-app.mdx', 'Use the main screens', 'Open account settings'],
  ];

  for (const [file, ...headings] of sections) {
    const content = readFileSync(path.join(docsDir, file), 'utf8');
    for (const heading of headings) {
      assert.ok(content.includes(`## ${heading}`), `${heading} is missing from ${file}`);
    }
    assert.doesNotMatch(content, /\biOS\b/i, `${file} must not describe iOS`);
  }
});

test('getting started is the root page and documentation links use root paths', () => {
  assert.equal(meta.pages[0], 'index');
  for (const file of readdirSync(docsDir).filter((name) => name.endsWith('.mdx'))) {
    const content = readFileSync(path.join(docsDir, file), 'utf8');
    assert.doesNotMatch(content, /\]\(\/docs\//, `${file} has a legacy /docs link`);
    assert.doesNotMatch(content, /\]\(\/help\//, `${file} has a legacy /help link`);
  }
});

test('discovery guide explains the refreshed, language-filtered Home section', () => {
  const content = readFileSync(path.join(docsDir, 'search-and-discovery.mdx'), 'utf8');
  assert.match(content, /\*\*Discover\*\* section with a fresh random selection/);
  assert.match(content, /Home language filter also applies to Discover/);
});

test('docs pages do not repeat the title rendered by DocsTitle', () => {
  for (const file of readdirSync(docsDir).filter((name) => name.endsWith('.mdx'))) {
    const content = readFileSync(path.join(docsDir, file), 'utf8');
    assert.doesNotMatch(content, /^# /m, `${file} contains a duplicate page title`);
  }
});
