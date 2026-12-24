import test from 'node:test';
import assert from 'node:assert/strict';
import { eventMessage, text } from './messages.mjs';

test('builds a branded, clickable song release with artwork and a safe timestamp', () => {
  const message = eventMessage({
    type: 'song.published',
    title: 'New Song',
    artist: 'Artist',
    album: 'Album',
    coverUrl: 'https://cdn.listengeet.com/cover.jpg',
    url: 'https://listengeet.com/t/track-id',
    releaseDate: '2026-12-24T09:00:00.000Z',
  });

  assert.equal(message.channel, 'newReleases');
  assert.equal(message.payload.embeds[0].color, 0xf4c542);
  assert.equal(message.payload.embeds[0].thumbnail.url, 'https://cdn.listengeet.com/cover.jpg');
  assert.equal(message.payload.embeds[0].timestamp, '2026-12-24T09:00:00.000Z');
  assert.equal(message.payload.components[0].components[0].url, 'https://listengeet.com/t/track-id');
});

test('prevents user-controlled mentions and unsafe link buttons', () => {
  const message = eventMessage({
    type: 'song.published',
    title: '@everyone',
    artist: 'Artist',
    coverUrl: 'javascript:alert(1)',
    url: 'http://evil.example/song',
  });

  assert.equal(text('@everyone @here'), '@\u200beveryone @\u200bhere');
  assert.equal(message.payload.embeds[0].title.includes('@everyone'), false);
  assert.equal(message.payload.embeds[0].thumbnail, undefined);
  assert.equal(message.payload.components.length, 0);
});
