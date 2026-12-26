import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePlaylistId, statusLabel } from './commands.mjs';

test('accepts playlist UUIDs only from ListenGeet playlist links', () => {
  const id = '123e4567-e89b-42d3-a456-426614174000';
  assert.equal(parsePlaylistId(id), id);
  assert.equal(parsePlaylistId(`https://listengeet.com/playlist/${id}`), id);
  assert.equal(parsePlaylistId(`https://www.listengeet.com/playlist/${id}`), id);
  assert.equal(parsePlaylistId(`https://listengeet.com.evil.example/playlist/${id}`), null);
  assert.equal(parsePlaylistId(`https://listengeet.com/artist/${id}`), null);
  assert.equal(parsePlaylistId('not-a-playlist-id'), null);
});

test('does not report unknown status values as operational', () => {
  assert.equal(statusLabel('operational'), 'Operational');
  assert.equal(statusLabel('degraded'), 'Degraded');
  assert.equal(statusLabel('down'), 'Unavailable');
  assert.equal(statusLabel('unverified'), 'Unknown');
});
