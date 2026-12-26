import test from 'node:test';
import assert from 'node:assert/strict';
import { createCommunityForumThread } from './events.mjs';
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

test('creates forum submissions with configured tags and no mention parsing', async (t) => {
  const previousFetch = globalThis.fetch;
  const previousToken = process.env.DISCORD_BOT_TOKEN;
  process.env.DISCORD_BOT_TOKEN = 'test-bot-token';
  let requestBody;
  globalThis.fetch = async (input, options) => {
    assert.match(String(input), /\/channels\/forum-id\/threads$/u);
    requestBody = JSON.parse(options.body);
    return new Response(JSON.stringify({ id: 'thread-id' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  };
  t.after(() => {
    globalThis.fetch = previousFetch;
    if (previousToken === undefined) delete process.env.DISCORD_BOT_TOKEN;
    else process.env.DISCORD_BOT_TOKEN = previousToken;
  });

  const thread = await createCommunityForumThread(
    {
      channels: { suggestions: 'forum-id' },
      forumTags: { suggestions: { Idea: 'tag-id' } },
    },
    'suggestions',
    'Idea',
    '@everyone add this',
    'Please consider this feature.',
  );

  assert.equal(thread.id, 'thread-id');
  assert.deepEqual(requestBody.applied_tags, ['tag-id']);
  assert.deepEqual(requestBody.message.allowed_mentions, { parse: [] });
  assert.equal(requestBody.name.includes('@everyone'), false);
});
