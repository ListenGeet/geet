import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autoModerationDefinitions,
  mergeForumTags,
  PRIVATE_CHANNEL_POLICIES,
  sameForumTags,
} from './setup-policy.mjs';
import { escalationTimeoutSeconds, moderationConfigFromEnv } from './moderation.mjs';

test('keeps developers out of general staff channels and limits log access', () => {
  for (const key of ['staffChat', 'moderationLog', 'incidentReports'])
    assert.equal(PRIVATE_CHANNEL_POLICIES[key].visible.includes('Developer'), false);
  assert.deepEqual(PRIVATE_CHANNEL_POLICIES.botLogs.visible, [
    'Owner',
    'Administrator',
    'Developer',
  ]);
  assert.deepEqual(PRIVATE_CHANNEL_POLICIES.devCoordination.visible, [
    'Owner',
    'Administrator',
    'Developer',
  ]);
});

test('adds forum tags without replacing user tags or their existing IDs', () => {
  const existing = [
    { id: '123', name: 'Custom label', moderated: true },
    { id: '456', name: 'Idea', moderated: false },
  ];
  const merged = mergeForumTags(existing, ['Idea', 'Other']);

  assert.equal(merged.length, 3);
  assert.deepEqual(merged[0], existing[0]);
  assert.deepEqual(merged[1], existing[1]);
  assert.deepEqual(merged[2], { name: 'Other', moderated: false });
  assert.equal(sameForumTags(existing, [...existing]), true);
});

test('configures native AutoMod rules and escalating, bounded thresholds', () => {
  const rules = autoModerationDefinitions({
    mentionLimit: 7,
    blockedDomains: ['bad.example'],
    exemptRoleIds: ['owner', 'owner', 'moderator'],
  });
  assert.deepEqual(rules.map((rule) => rule.trigger_type), [3, 5, 1]);
  assert.equal(rules[1].trigger_metadata.mention_total_limit, 7);
  assert.deepEqual(rules[2].trigger_metadata.keyword_filter, ['*bad.example*']);
  assert.deepEqual(rules[0].exempt_roles, ['owner', 'moderator']);
  assert.equal(rules[0].actions[0].type, 1);

  const settings = moderationConfigFromEnv({
    DISCORD_AUTOMOD_MENTION_LIMIT: '8',
    DISCORD_VIOLATION_WINDOW_SECONDS: '600',
    DISCORD_ESCALATION_TIMEOUTS_SECONDS: '30,180,600',
    DISCORD_AUTOMOD_BLOCKED_DOMAINS: 'bad.example, scam.test',
  });
  assert.equal(settings.mentionLimit, 8);
  assert.equal(settings.violationWindowMs, 600_000);
  assert.deepEqual(settings.escalationTimeoutsSeconds, [30, 180, 600]);
  assert.deepEqual(settings.blockedDomains, ['bad.example', 'scam.test']);
  assert.equal(escalationTimeoutSeconds(1, settings.escalationTimeoutsSeconds), null);
  assert.equal(escalationTimeoutSeconds(2, settings.escalationTimeoutsSeconds), 30);
  assert.equal(escalationTimeoutSeconds(99, settings.escalationTimeoutsSeconds), 600);
  assert.throws(
    () => moderationConfigFromEnv({ DISCORD_ESCALATION_TIMEOUTS_SECONDS: '300,60' }),
    /must be increasing/u,
  );
});
