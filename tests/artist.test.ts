import { test } from 'node:test';
import assert from 'node:assert/strict';
import { primaryArtist } from '../src/lib/artist';

test('uses the lead credit as the primary artist', () => {
  assert.equal(primaryArtist('Karan Aujla, Mxrci'), 'Karan Aujla');
  assert.equal(primaryArtist('Karan Aujla, Ikky'), 'Karan Aujla');
  assert.equal(primaryArtist('Karan Aujla'), 'Karan Aujla');
});

test('trims whitespace around the primary artist', () => {
  assert.equal(primaryArtist('  Karan Aujla , Mxrci'), 'Karan Aujla');
});