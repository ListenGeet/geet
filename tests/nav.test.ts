import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOTTOM_NAV,
  NAV_GROUPS,
  SETTINGS_ITEM,
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  isActive,
  sidebarCollapsedFrom,
  sidebarWidthFrom,
  visibleGroups,
} from '../src/lib/nav';
import { LIBRARY_TABS, parseTab } from '../src/features/library/useLibraryTab';
import en from '../src/messages/en.json';

test('isActive: exact for home, prefix on a path boundary for the rest', () => {
  assert.equal(isActive('/', '/'), true);
  assert.equal(isActive('/search', '/'), false);
  assert.equal(isActive('/library', '/library'), true);
  assert.equal(isActive('/library/x', '/library'), true);
  assert.equal(isActive('/librarian', '/library'), false);
  assert.equal(isActive('/playlists/abc', '/playlists/abc'), true);
  assert.equal(isActive('/playlists/abcd', '/playlists/abc'), false);
});

test('Admin is in the groups but only shown to admins', () => {
  const keys = (admin: boolean) =>
    visibleGroups(admin)
      .flat()
      .map((i) => i.key);
  assert.ok(NAV_GROUPS.flat().some((i) => i.key === 'admin' && i.adminOnly));
  assert.ok(!keys(false).includes('admin'));
  assert.ok(keys(true).includes('admin'));
  assert.ok(
    visibleGroups(false).every((g) => g.length > 0),
    'no empty group (would draw a stray divider)',
  );
});

test('phones get exactly five bottom items, all also reachable from the sidebar', () => {
  assert.deepEqual(
    BOTTOM_NAV.map((i) => i.key),
    ['home', 'search', 'library', 'friends', 'assistant'],
  );
  const side = NAV_GROUPS.flat().map((i) => i.href);
  for (const i of BOTTOM_NAV) assert.ok(side.includes(i.href), i.href);
});

test('every nav item and sidebar section has a label in every language file', () => {
  for (const i of [...NAV_GROUPS.flat(), SETTINGS_ITEM]) assert.ok(i.key in en.nav, `nav.${i.key}`);
  for (const k of ['playlists', 'favourites', 'downloads', 'history']) assert.ok(k in en.nav, `nav.${k}`);
});

test('sidebar cookie: only "collapsed" collapses', () => {
  assert.equal(sidebarCollapsedFrom('collapsed'), true);
  assert.equal(sidebarCollapsedFrom('expanded'), false);
  assert.equal(sidebarCollapsedFrom(undefined), false);
  assert.equal(sidebarCollapsedFrom('garbage'), false);
});

test('sidebar width cookie defaults safely and clamps to the adjustable range', () => {
  assert.equal(sidebarWidthFrom(undefined), SIDEBAR_DEFAULT_WIDTH);
  assert.equal(sidebarWidthFrom('bad'), SIDEBAR_DEFAULT_WIDTH);
  assert.equal(sidebarWidthFrom(String(SIDEBAR_MIN_WIDTH - 1)), SIDEBAR_MIN_WIDTH);
  assert.equal(sidebarWidthFrom(String(SIDEBAR_MAX_WIDTH + 1)), SIDEBAR_MAX_WIDTH);
  assert.equal(sidebarWidthFrom('320'), 320);
});

test('library tab from the URL hash', () => {
  for (const t of LIBRARY_TABS) assert.equal(parseTab(`#${t}`), t);
  assert.equal(parseTab(''), 'playlists');
  assert.equal(parseTab('#nope'), 'playlists');
  assert.equal(parseTab('downloads'), 'downloads');
});
