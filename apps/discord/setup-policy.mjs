export const PRIVATE_CHANNEL_POLICIES = Object.freeze({
  staffChat: {
    visible: ['Owner', 'Administrator', 'Moderator'],
    writable: true,
  },
  moderationLog: {
    visible: ['Owner', 'Administrator', 'Moderator'],
    writable: false,
  },
  incidentReports: {
    visible: ['Owner', 'Administrator', 'Moderator'],
    writable: true,
  },
  botLogs: {
    visible: ['Owner', 'Administrator', 'Developer'],
    writable: false,
  },
  devCoordination: {
    visible: ['Owner', 'Administrator', 'Developer'],
    writable: true,
  },
});

export function mergeForumTags(existingTags, desiredNames) {
  const tags = (existingTags ?? []).map((tag) => ({ ...tag }));
  const names = new Set(tags.map((tag) => String(tag.name).toLocaleLowerCase('en-US')));
  for (const name of desiredNames) {
    const normalized = name.toLocaleLowerCase('en-US');
    if (names.has(normalized)) continue;
    if (tags.length >= 20)
      throw new Error('Discord forums support at most 20 tags; remove an unused tag before setup.');
    tags.push({ name, moderated: false });
    names.add(normalized);
  }
  return tags;
}

export function sameForumTags(left, right) {
  const normalize = (tags) =>
    (tags ?? [])
      .map((tag) => JSON.stringify(tag))
      .sort();
  return JSON.stringify(normalize(left)) === JSON.stringify(normalize(right));
}

export function forumTagId(config, channelKey, tagName) {
  const tags = config.forumTags?.[channelKey] ?? {};
  return Object.entries(tags).find(
    ([name]) => name.toLocaleLowerCase('en-US') === tagName.toLocaleLowerCase('en-US'),
  )?.[1];
}

export function autoModerationDefinitions({ mentionLimit, blockedDomains, exemptRoleIds }) {
  const actions = [
    {
      type: 1,
      metadata: {
        custom_message: 'This message was blocked by ListenGeet community safety settings.',
      },
    },
  ];
  const exempt_roles = [...new Set(exemptRoleIds.filter(Boolean))];
  const rules = [
    {
      key: 'spam',
      name: 'ListenGeet anti-spam',
      event_type: 1,
      trigger_type: 3,
      actions,
      enabled: true,
      exempt_roles,
    },
    {
      key: 'mentions',
      name: 'ListenGeet mention protection',
      event_type: 1,
      trigger_type: 5,
      trigger_metadata: {
        mention_total_limit: mentionLimit,
        mention_raid_protection_enabled: true,
      },
      actions,
      enabled: true,
      exempt_roles,
    },
  ];
  if (blockedDomains.length) {
    rules.push({
      key: 'blockedDomains',
      name: 'ListenGeet blocked domains',
      event_type: 1,
      trigger_type: 1,
      trigger_metadata: {
        keyword_filter: blockedDomains.map((domain) => `*${domain}*`),
      },
      actions,
      enabled: true,
      exempt_roles,
    });
  }
  return rules;
}
