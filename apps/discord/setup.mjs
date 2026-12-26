import { randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { discordRequest } from './discord-rest.mjs';
import { moderationConfigFromEnv } from './moderation.mjs';
import {
  autoModerationDefinitions,
  mergeForumTags,
  PRIVATE_CHANNEL_POLICIES,
  sameForumTags,
} from './setup-policy.mjs';
import {
  loadEnvironment,
  readDiscordConfig,
  updateEnvironment,
  writeDiscordConfig,
} from './config.mjs';

loadEnvironment();

const P = {
  kick: 1n << 1n,
  ban: 1n << 2n,
  manageChannels: 1n << 4n,
  viewAuditLog: 1n << 7n,
  view: 1n << 10n,
  send: 1n << 11n,
  manageMessages: 1n << 13n,
  embed: 1n << 14n,
  attach: 1n << 15n,
  history: 1n << 16n,
  createPublicThreads: 1n << 35n,
  sendInThreads: 1n << 38n,
  manageRoles: 1n << 28n,
  manageWebhooks: 1n << 29n,
  connect: 1n << 20n,
  speak: 1n << 21n,
  moderate: 1n << 40n,
  manageGuild: 1n << 5n,
};
const mask = (...permissions) => permissions.reduce((value, permission) => value | permission, 0n);
const flags = (allow = 0n, deny = 0n) => ({ allow: allow.toString(), deny: deny.toString() });

const roleDefinitions = [
  {
    name: 'Owner',
    color: 0xf1c40f,
    permissions: mask(
      P.manageGuild,
      P.manageChannels,
      P.manageRoles,
      P.manageWebhooks,
      P.viewAuditLog,
      P.manageMessages,
      P.kick,
      P.ban,
      P.moderate,
    ),
  },
  {
    name: 'Administrator',
    color: 0xed4245,
    permissions: mask(
      P.manageGuild,
      P.manageChannels,
      P.manageRoles,
      P.manageWebhooks,
      P.viewAuditLog,
      P.manageMessages,
      P.kick,
      P.ban,
      P.moderate,
    ),
  },
  {
    name: 'Moderator',
    color: 0x5865f2,
    permissions: mask(P.viewAuditLog, P.manageMessages, P.kick, P.moderate),
  },
  { name: 'Developer', color: 0x2ecc71, permissions: 0n },
  { name: 'Contributor', color: 0x9b59b6, permissions: 0n },
  { name: 'Artist', color: 0xe91e63, permissions: 0n },
  { name: 'Listener', color: 0x3498db, permissions: 0n },
  { name: 'Bots', color: 0x95a5a6, permissions: 0n },
];

const staffRoles = ['Owner', 'Administrator', 'Moderator'];
const moderatorRoles = ['Owner', 'Administrator', 'Moderator'];
const report = [];

function record(action, resource, detail) {
  report.push(`${action.padEnd(8)} ${resource} ${detail}`);
}

function overwrite(targetId, type, allow = 0n, deny = 0n) {
  const bits = flags(allow, deny);
  return { id: targetId, type, ...bits };
}

function sameOverwrites(current, desired) {
  const normalize = (overwrites) =>
    overwrites
      .map(({ id, type, allow, deny }) => `${type}:${id}:${allow}:${deny}`)
      .sort();
  return JSON.stringify(normalize(current ?? [])) === JSON.stringify(normalize(desired));
}

function roleOverwrites(roleIds, allow, deny = 0n) {
  return roleIds.map((id) => overwrite(id, 0, allow, deny));
}

function channelPermissions(key, everyoneId, roleIds, botRoleId, botUserRoleId) {
  const canView = P.view | P.history;
  const canSpeak = canView | P.send | P.embed | P.attach;
  const botCanManage = canSpeak | P.createPublicThreads | P.sendInThreads;
  const readOnly = new Set([
    'welcome',
    'rules',
    'announcements',
    'changelog',
    'platformStatus',
    'newReleases',
    'newAlbums',
    'newArtists',
    'newPlaylists',
    'copyrightRequests',
  ]);
  const forums = new Set([
    'suggestions',
    'feedback',
    'introduceYourself',
    'bugReports',
    'featureRequests',
    'help',
    'reportASong',
  ]);
  const staffOnly = new Set(Object.keys(PRIVATE_CHANNEL_POLICIES));
  const botOverwrites = [botRoleId, botUserRoleId]
    .filter(Boolean)
    .map((id) => overwrite(id, 0, botCanManage));

  if (staffOnly.has(key)) {
    const overrides = [overwrite(everyoneId, 0, 0n, P.view)];
    const policy = PRIVATE_CHANNEL_POLICIES[key];
    for (const name of policy.visible) {
      overrides.push(
        overwrite(
          roleIds[name],
          0,
          policy.writable ? canView | P.send : canView,
          policy.writable ? 0n : P.send,
        ),
      );
    }
    overrides.push(...botOverwrites);
    return overrides;
  }

  const overrides = [overwrite(everyoneId, 0, canView)];
  if (readOnly.has(key)) {
    overrides[0] = overwrite(
      everyoneId,
      0,
      canView,
      P.send | P.createPublicThreads | P.sendInThreads,
    );
    overrides.push(...roleOverwrites(roleIds.moderators, canSpeak));
  } else if (forums.has(key)) {
    const forumPerms = canView | P.createPublicThreads | P.sendInThreads | P.embed;
    overrides[0] = overwrite(everyoneId, 0, forumPerms);
  } else if (key === 'generalLounge' || key === 'musicLounge') {
    overrides[0] = overwrite(everyoneId, 0, canView | P.connect | P.speak);
  } else if (key === 'developerLounge') {
    overrides[0] = overwrite(everyoneId, 0, canView | P.connect);
    overrides.push(...roleOverwrites(roleIds.developers, P.connect | P.speak));
  } else {
    overrides[0] = overwrite(everyoneId, 0, canSpeak);
  }
  overrides.push(...botOverwrites);
  return overrides;
}

const channels = [
  {
    key: 'welcome',
    name: 'welcome',
    type: 0,
    topic: 'Welcome to ListenGeet. Start with #rules and use /help if you need support.',
    hook: true,
  },
  { key: 'rules', name: 'rules', type: 0, topic: 'Community rules and member safety.' },
  {
    key: 'announcements',
    name: 'announcements',
    type: 5,
    topic: 'Official ListenGeet news and community announcements.',
    hook: true,
  },
  { key: 'changelog', name: 'changelog', type: 0, topic: 'ListenGeet product changes.' },
  { key: 'platformStatus', name: 'platform-status', type: 0, topic: 'Service health and maintenance updates.' , hook: true },
  { key: 'newReleases', name: 'new-releases', type: 0, topic: 'Songs published on ListenGeet.', hook: true },
  { key: 'newAlbums', name: 'new-albums', type: 0, topic: 'Newly published ListenGeet albums.', hook: true },
  { key: 'newArtists', name: 'new-artists', type: 0, topic: 'Artists with their first published ListenGeet release.', hook: true },
  { key: 'newPlaylists', name: 'new-playlists', type: 0, topic: 'New public playlists shared on ListenGeet.', hook: true },
  { key: 'musicNews', name: 'music-news', type: 0, topic: 'Music news and discovery.' },
  { key: 'general', name: 'general', type: 0, topic: 'General ListenGeet community chat.' },
  { key: 'musicDiscussion', name: 'music-discussion', type: 0, topic: 'Discuss music, artists, and releases.' },
  {
    key: 'suggestions',
    name: 'suggestions',
    type: 15,
    topic: 'One feature suggestion per forum post.',
    tags: ['Idea', 'Discovery', 'Playback', 'Accessibility', 'Other'],
  },
  {
    key: 'feedback',
    name: 'feedback',
    type: 15,
    topic: 'Share constructive feedback in a forum post.',
    tags: ['Website', 'Mobile', 'Listening', 'Accessibility', 'Other'],
  },
  { key: 'introduceYourself', name: 'introduce-yourself', type: 15, topic: 'Introduce yourself to the community.' },
  { key: 'development', name: 'development', type: 0, topic: 'Geet development and technical discussion.', hook: true },
  { key: 'apiDiscussion', name: 'api-discussion', type: 0, topic: 'Discuss the ListenGeet API and integrations.' },
  { key: 'devCoordination', name: 'dev-coordination', type: 0, topic: 'Private developer and maintainer coordination.' },
  {
    key: 'bugReports',
    name: 'bug-reports',
    type: 15,
    topic: 'Report reproducible bugs. Do not post secrets or personal data.',
    tags: ['Web', 'Mobile', 'Playback', 'Uploads', 'Other'],
  },
  {
    key: 'featureRequests',
    name: 'feature-requests',
    type: 15,
    topic: 'Propose product features and improvements.',
    tags: ['Playback', 'Discovery', 'Playlists', 'Accessibility', 'Other'],
  },
  { key: 'contributors', name: 'contributors', type: 0, topic: 'Coordinate open-source contributions.', hook: true },
  { key: 'help', name: 'help', type: 15, topic: 'Use /help to open a support thread. Keep personal information private.' },
  { key: 'reportASong', name: 'report-a-song', type: 15, topic: 'Discuss song reports without sharing personal or legal documents.' },
  { key: 'copyrightRequests', name: 'copyright-requests', type: 0, topic: 'Use https://listengeet.com/copyright for private rights requests.' },
  { key: 'staffChat', name: 'staff-chat', type: 0 },
  { key: 'moderationLog', name: 'moderation-log', type: 0 },
  { key: 'botLogs', name: 'bot-logs', type: 0 },
  { key: 'incidentReports', name: 'incident-reports', type: 0 },
  { key: 'generalLounge', name: 'General Lounge', type: 2 },
  { key: 'musicLounge', name: 'Music Lounge', type: 2 },
  { key: 'developerLounge', name: 'Developer Lounge', type: 2 },
];

const categories = [
  { name: 'WELCOME & INFORMATION', keys: ['welcome', 'rules', 'announcements', 'changelog', 'platformStatus'] },
  { name: 'LISTENGEET', keys: ['newReleases', 'newAlbums', 'newArtists', 'newPlaylists', 'musicNews'] },
  { name: 'COMMUNITY', keys: ['general', 'musicDiscussion', 'suggestions', 'feedback', 'introduceYourself'] },
  { name: 'DEVELOPERS', keys: ['development', 'apiDiscussion', 'devCoordination', 'bugReports', 'featureRequests', 'contributors'] },
  { name: 'SUPPORT', keys: ['help', 'reportASong', 'copyrightRequests'] },
  { name: 'PRIVATE STAFF', keys: ['staffChat', 'moderationLog', 'botLogs', 'incidentReports'] },
  { name: 'VOICE', keys: ['generalLounge', 'musicLounge', 'developerLounge'] },
];

const slashCommands = [
  { name: 'about', description: 'Learn about ListenGeet.' },
  { name: 'status', description: 'Check ListenGeet service status.' },
  { name: 'latest', description: 'See the latest published ListenGeet song.' },
  {
    name: 'artist',
    description: 'Find an artist on ListenGeet.',
    options: [{ type: 3, name: 'name', description: 'Artist name', required: true, max_length: 80 }],
  },
  { name: 'submit', description: 'Open the ListenGeet song upload page.' },
  { name: 'report', description: 'Open the private ListenGeet copyright and song report form.' },
  { name: 'help', description: 'Open a support thread with the community team.', options: [
    { type: 3, name: 'question', description: 'Brief, non-sensitive question', required: false, max_length: 500 },
  ] },
  { name: 'invite', description: 'Invite someone to the ListenGeet Discord community.' },
  { name: 'rules', description: 'Show the ListenGeet community rules.' },
  {
    name: 'suggest',
    description: 'Post a ListenGeet feature suggestion.',
    options: [
      { type: 3, name: 'title', description: 'Suggestion title', required: true, max_length: 100 },
      { type: 3, name: 'message', description: 'What would you like to see?', required: true, max_length: 1000 },
    ],
  },
  {
    name: 'bug',
    description: 'Report a reproducible ListenGeet bug.',
    options: [
      { type: 3, name: 'title', description: 'Brief issue title', required: true, max_length: 100 },
      { type: 3, name: 'message', description: 'What happened and how can it be reproduced?', required: true, max_length: 1000 },
    ],
  },
  {
    name: 'feedback',
    description: 'Share constructive ListenGeet feedback.',
    options: [
      { type: 3, name: 'title', description: 'Feedback title', required: true, max_length: 100 },
      { type: 3, name: 'message', description: 'Share your feedback', required: true, max_length: 1000 },
    ],
  },
  { name: 'release', description: 'See the latest published ListenGeet release.' },
  {
    name: 'playlist',
    description: 'Open a public ListenGeet playlist.',
    options: [
      { type: 3, name: 'id', description: 'Public playlist ID or ListenGeet playlist URL', required: true, max_length: 120 },
    ],
  },
  { name: 'events', description: 'See upcoming ListenGeet community events.' },
  { name: 'contribute', description: 'Find out how to contribute to ListenGeet.' },
  { name: 'links', description: 'Show official ListenGeet links.' },
  {
    name: 'announce',
    description: 'Post a ListenGeet community announcement (owners and administrators only).',
    default_member_permissions: P.manageGuild.toString(),
    options: [
      { type: 3, name: 'title', description: 'Announcement title', required: true, max_length: 120 },
      { type: 3, name: 'message', description: 'Announcement message', required: true, max_length: 1800 },
    ],
  },
];

function samePermissions(role, definition) {
  return role.name === definition.name &&
    role.permissions === definition.permissions.toString() &&
    role.color === definition.color &&
    role.hoist === false &&
    role.mentionable === false;
}

async function ensureRoles(guildId, botUserId, previousConfig) {
  let guildRoles = await discordRequest(`/guilds/${guildId}/roles`);
  const roles = {};
  for (const definition of roleDefinitions) {
    const managedId = previousConfig?.roles?.[definition.name];
    let role = managedId ? guildRoles.find((candidate) => candidate.id === managedId) : undefined;
    const sameName = guildRoles.find((candidate) => candidate.name === definition.name);
    if (!managedId && sameName)
      throw new Error(
        `Role "${definition.name}" already exists but is not recorded as managed by this setup. It was left unchanged; resolve the name collision or restore apps/discord/.discord-config.json.`,
      );
    if (managedId && !role && sameName)
      throw new Error(
        `The stored ListenGeet role ID for "${definition.name}" no longer exists, and another role uses that name. The existing role was left unchanged.`,
      );
    if (!role) {
      role = await discordRequest(`/guilds/${guildId}/roles`, {
        method: 'POST',
        body: {
          name: definition.name,
          color: definition.color,
          permissions: definition.permissions.toString(),
          hoist: false,
          mentionable: false,
        },
      });
      record('created', `role ${definition.name}`, role.id);
      guildRoles.push(role);
    } else if (!samePermissions(role, definition)) {
      role = await discordRequest(`/guilds/${guildId}/roles/${role.id}`, {
        method: 'PATCH',
        body: {
          name: definition.name,
          color: definition.color,
          permissions: definition.permissions.toString(),
          hoist: false,
          mentionable: false,
        },
      });
      record('updated', `role ${definition.name}`, role.id);
      guildRoles = guildRoles.map((current) => current.id === role.id ? role : current);
    } else {
      record('unchanged', `role ${definition.name}`, role.id);
    }
    roles[definition.name] = role.id;
    writeDiscordConfig({
      ...(previousConfig ?? {}),
      guildId,
      roles: { ...(previousConfig?.roles ?? {}), ...roles },
    });
  }

  guildRoles = await discordRequest(`/guilds/${guildId}/roles`);
  const botRole = guildRoles.find((role) => role.tags?.bot_id === botUserId);
  if (!botRole) throw new Error('The bot-managed server role was not found.');
  if (botRole.position <= roleDefinitions.length)
    throw new Error('Move the bot role above the server roles, then rerun discord:setup.');
  const ordered = roleDefinitions.map((role, index) => ({
    id: roles[role.name],
    position: botRole.position - 1 - index,
  }));
  await discordRequest(`/guilds/${guildId}/roles`, { method: 'PATCH', body: ordered });
  record('ordered', 'roles', 'Owner → Administrator → Moderator → Developer → Contributor → Artist → Listener → Bots');
  await discordRequest(`/guilds/${guildId}/members/${botUserId}/roles/${roles.Bots}`, {
    method: 'PUT',
  });
  record('assigned', 'Bots role', `bot ${botUserId}`);
  return { roles, botRoleId: botRole.id };
}

function categoryPermissions(name, everyoneId, roles, botRoleId, botUserRoleId) {
  const isPrivate = name === 'PRIVATE STAFF';
  const everyoneAllow = isPrivate ? 0n : P.view | P.history;
  const everyoneDeny = isPrivate ? P.view : 0n;
  const overwrites = [overwrite(everyoneId, 0, everyoneAllow, everyoneDeny)];
  for (const id of roles.staff) overwrites.push(overwrite(id, 0, P.view | P.history));
  if (botRoleId) overwrites.push(overwrite(botRoleId, 0, P.view | P.history));
  if (botUserRoleId) overwrites.push(overwrite(botUserRoleId, 0, P.view | P.history));
  return overwrites;
}

async function ensureChannels(guildId, everyoneId, roles, botRoleId, botUserRoleId) {
  let existing = await discordRequest(`/guilds/${guildId}/channels`);
  const categoryIds = {};
  const channelIds = {};
  const definitionsByKey = new Map(channels.map((channel) => [channel.key, channel]));
  const definitionsByName = new Map(existing.map((channel) => [`${channel.type}:${channel.name}`, channel]));

  for (const category of categories) {
    let current = existing.find((channel) => channel.type === 4 && channel.name === category.name);
    if (!current && existing.some((channel) => channel.name === category.name))
      throw new Error(`A non-category channel is already named ${category.name}.`);
    const permission_overwrites = categoryPermissions(
      category.name,
      everyoneId,
      { staff: staffRoles.map((name) => roles[name]) },
      botRoleId,
      botUserRoleId,
    );
    if (!current) {
      current = await discordRequest(`/guilds/${guildId}/channels`, {
        method: 'POST',
        body: { name: category.name, type: 4, permission_overwrites },
        label: `category ${category.name}`,
      });
      existing.push(current);
      record('created', 'category', category.name);
    } else {
      if (sameOverwrites(current.permission_overwrites, permission_overwrites)) {
        record('unchanged', 'category', category.name);
      } else {
        await discordRequest(`/channels/${current.id}`, {
          method: 'PATCH',
          body: { permission_overwrites },
          label: `category ${category.name} permissions`,
        });
        record('updated', 'category', category.name);
      }
    }
    categoryIds[category.name] = current.id;
  }

  for (const category of categories) {
    for (const key of category.keys) {
      const definition = definitionsByKey.get(key);
      if (!definition) throw new Error(`Missing channel configuration for ${key}`);
      let current = definitionsByName.get(`${definition.type}:${definition.name}`);
      if (!current) {
        const sameName = existing.find((channel) => channel.name === definition.name);
        if (sameName)
          throw new Error(`Channel ${definition.name} exists with type ${sameName.type}, expected ${definition.type}.`);
      }
      const permission_overwrites = channelPermissions(
        key,
        everyoneId,
        {
          staff: staffRoles.map((name) => roles[name]),
          moderators: moderatorRoles.map((name) => roles[name]),
          developers: ['Developer', 'Contributor', 'Artist', 'Listener'].map((name) => roles[name]),
          Owner: roles.Owner,
          Administrator: roles.Administrator,
          Moderator: roles.Moderator,
          Developer: roles.Developer,
        },
        roles.Bots,
        botUserRoleId,
      );
      const forumTags = definition.type === 15
        ? mergeForumTags(current?.available_tags, definition.tags ?? [])
        : undefined;
      const body = {
        name: definition.name,
        type: definition.type,
        parent_id: categoryIds[category.name],
        permission_overwrites,
        ...(definition.topic ? { topic: definition.topic } : {}),
        ...(definition.type === 15
          ? {
              available_tags: forumTags,
              default_auto_archive_duration: current?.default_auto_archive_duration ?? 1440,
              default_sort_order: current?.default_sort_order ?? 0,
              default_forum_layout: current?.default_forum_layout ?? 1,
            }
          : {}),
      };
      if (!current) {
        current = await discordRequest(`/guilds/${guildId}/channels`, {
          method: 'POST',
          body,
          label: `channel #${definition.name}`,
        });
        existing.push(current);
        definitionsByName.set(`${definition.type}:${definition.name}`, current);
        record('created', `channel #${definition.name}`, current.id);
      } else {
        const unchanged =
          current.parent_id === categoryIds[category.name] &&
          current.topic === (definition.topic ?? null) &&
          sameOverwrites(current.permission_overwrites, permission_overwrites) &&
          (definition.type !== 15 ||
            (sameForumTags(current.available_tags, forumTags) &&
              current.default_auto_archive_duration === body.default_auto_archive_duration &&
              current.default_sort_order === body.default_sort_order &&
              current.default_forum_layout === body.default_forum_layout));
        if (unchanged) {
          record('unchanged', `channel #${definition.name}`, current.id);
        } else {
          current = await discordRequest(`/channels/${current.id}`, {
            method: 'PATCH',
            body,
            label: `channel #${definition.name}`,
          });
          existing = existing.map((item) => item.id === current.id ? current : item);
          definitionsByName.set(`${definition.type}:${definition.name}`, current);
          record('updated', `channel #${definition.name}`, current.id);
        }
      }
      channelIds[key] = current.id;
    }
  }

  const positions = [];
  let position = 0;
  for (const category of categories) {
    positions.push({ id: categoryIds[category.name], position: position++ });
    for (const key of category.keys)
      positions.push({ id: channelIds[key], position: position++ });
  }
  await discordRequest(`/guilds/${guildId}/channels`, {
    method: 'PATCH',
    body: positions,
    label: 'channel ordering',
  });
  record('ordered', 'channels', `${categories.length} categories and ${channels.length} channels`);
  const forumTags = {};
  for (const definition of channels.filter((channel) => channel.type === 15 && channel.tags)) {
    const current = definitionsByName.get(`${definition.type}:${definition.name}`);
    const tagIds = Object.fromEntries(
      (current?.available_tags ?? [])
        .filter((tag) => definition.tags.some(
          (name) => name.toLocaleLowerCase('en-US') === tag.name.toLocaleLowerCase('en-US'),
        ))
        .map((tag) => [tag.name, tag.id]),
    );
    forumTags[definition.key] = tagIds;
  }
  return { categoryIds, channelIds, forumTags };
}

async function ensureAutoModeration(guildId, roles, previousConfig, settings) {
  const exemptRoles = [
    roles.Owner,
    roles.Administrator,
    roles.Moderator,
    roles.Developer,
    roles.Bots,
  ];
  const definitions = autoModerationDefinitions({
    mentionLimit: settings.mentionLimit,
    blockedDomains: settings.blockedDomains,
    exemptRoleIds: exemptRoles,
  });
  let currentRules;
  try {
    currentRules = await discordRequest(`/guilds/${guildId}/auto-moderation/rules`);
  } catch (error) {
    if (error.status === 403)
      throw new Error('Discord AutoMod setup requires the bot to have Manage Server permission; grant it temporarily, then rerun setup.');
    throw error;
  }

  const autoModRules = { ...(previousConfig?.autoModRules ?? {}) };
  for (const definition of definitions) {
    const { key, ...body } = definition;
    const managedId = autoModRules[key];
    let current = managedId
      ? currentRules.find((rule) => rule.id === managedId)
      : undefined;
    if (!current && currentRules.some((rule) => rule.name === definition.name)) {
      record('manual', `AutoMod ${definition.name}`, 'an unrecognized same-name rule was left unchanged');
      continue;
    }
    if (current) {
      await discordRequest(`/guilds/${guildId}/auto-moderation/rules/${current.id}`, {
        method: 'PATCH',
        body,
      });
      record('updated', 'AutoMod rule', definition.name);
    } else {
      current = await discordRequest(`/guilds/${guildId}/auto-moderation/rules`, {
        method: 'POST',
        body,
      });
      currentRules.push(current);
      record('created', 'AutoMod rule', definition.name);
    }
    autoModRules[key] = current.id;
    writeDiscordConfig({ ...previousConfig, autoModRules });
  }
  return autoModRules;
}

async function ensureWebhooks(channelIds, previousConfig) {
  const webhooks = {};
  const webhookEnvironment = {};
  for (const definition of channels.filter((channel) => channel.hook)) {
    const channelId = channelIds[definition.key];
    const name = `ListenGeet ${definition.name}`;
    const current = await discordRequest(`/channels/${channelId}/webhooks`);
    let webhook = current.find((candidate) => candidate.name === name);
    const previous = previousConfig?.webhooks?.[definition.key];
    const envKey = `DISCORD_WEBHOOK_${definition.key.replace(/[A-Z]/gu, (letter) => `_${letter}`).toUpperCase()}`;
    if (!webhook) {
      webhook = await discordRequest(`/channels/${channelId}/webhooks`, {
        method: 'POST',
        body: { name },
      });
      record('created', `webhook for #${definition.name}`, webhook.id);
    } else {
      record('unchanged', `webhook for #${definition.name}`, webhook.id);
    }
    let existingUrl;
    try {
      existingUrl = new URL(process.env[envKey] ?? '');
    } catch {}
    const environmentMatch =
      existingUrl?.protocol === 'https:' &&
      existingUrl.hostname === 'discord.com' &&
      !existingUrl.username &&
      !existingUrl.password &&
      !existingUrl.search &&
      !existingUrl.hash
        ? /^\/api\/webhooks\/(\d+)\/([A-Za-z0-9._-]+)$/u.exec(existingUrl.pathname)
        : undefined;
    const environmentToken =
      environmentMatch?.[1] === webhook.id ? environmentMatch[2] : undefined;
    const storedToken =
      webhook.token ??
      (previous?.id === webhook.id ? previous.token : undefined) ??
      environmentToken;
    if (storedToken) {
      webhookEnvironment[envKey] = `https://discord.com/api/webhooks/${webhook.id}/${storedToken}`;
    } else {
      webhookEnvironment[envKey] = '';
      record('manual', `webhook secret for #${definition.name}`, `${envKey} unavailable; bot REST fallback enabled`);
    }
    webhooks[definition.key] = { id: webhook.id, name, channelId };
  }
  return { webhooks, webhookEnvironment };
}

async function main() {
  const [nodeMajor, nodeMinor] = process.versions.node.split('.').map(Number);
  if (nodeMajor < 22 || (nodeMajor === 22 && nodeMinor < 12))
    throw new Error('Discord setup requires Node.js 22.12 or newer.');
  const token = process.env.DISCORD_BOT_TOKEN;
  const guildId = process.env.DISCORD_GUILD_ID;
  if (!token || !guildId)
    throw new Error('Set DISCORD_BOT_TOKEN and DISCORD_GUILD_ID in apps/discord/.env first.');
  if (!/^\d{17,20}$/u.test(guildId)) throw new Error('DISCORD_GUILD_ID is not a valid Discord snowflake.');

  const previousConfig = readDiscordConfig();
  if (previousConfig?.guildId && previousConfig.guildId !== guildId)
    throw new Error(
      'apps/discord/.discord-config.json belongs to a different server. Restore that server config or move it aside before configuring another server.',
    );
  const moderationSettings = moderationConfigFromEnv();
  const [botUser, guild] = await Promise.all([
    discordRequest('/users/@me'),
    discordRequest(`/guilds/${guildId}`),
  ]);
  if (!botUser?.id || !guild?.id)
    throw new Error('Discord did not return the bot or server identity.');
  if (!guild.features?.includes('COMMUNITY'))
    throw new Error(
      "Enable Community in this Discord server's settings before setup; announcement and forum channels require it.",
    );
  const applicationId = botUser.id;
  console.info(`Configuring ${guild.name} (${guild.id}) as ${botUser.username}.`);

  const { roles, botRoleId } = await ensureRoles(guildId, botUser.id, previousConfig);
  let workingConfig = {
    ...(previousConfig ?? {}),
    guildId,
    applicationId,
    botUserId: botUser.id,
    botRoleId,
    roles,
  };
  writeDiscordConfig(workingConfig);
  await discordRequest(`/guilds/${guildId}/members/${guild.owner_id}/roles/${roles.Owner}`, {
    method: 'PUT',
  });
  record('assigned', 'Owner role', `server owner ${guild.owner_id}`);
  const botUserRoleId = botRoleId;
  const { categoryIds, channelIds, forumTags } = await ensureChannels(
    guildId,
    guild.id,
    roles,
    roles.Bots,
    botUserRoleId,
  );
  workingConfig = {
    ...workingConfig,
    categories: categoryIds,
    channels: channelIds,
    forumChannels: channels.filter((channel) => channel.type === 15).map((channel) => channel.key),
    forumTags,
  };
  writeDiscordConfig(workingConfig);
  const autoModRules = await ensureAutoModeration(
    guildId,
    roles,
    workingConfig,
    moderationSettings,
  );
  workingConfig = { ...workingConfig, autoModRules };
  const { webhooks, webhookEnvironment } = await ensureWebhooks(channelIds, previousConfig);
  await discordRequest(`/applications/${applicationId}/guilds/${guildId}/commands`, {
    method: 'PUT',
    body: slashCommands,
  });
  record('updated', 'slash commands', `${slashCommands.length} commands registered`);

  const eventSecret = process.env.DISCORD_EVENT_SECRET || randomBytes(32).toString('hex');
  const githubSecret =
    process.env.DISCORD_GITHUB_WEBHOOK_SECRET || randomBytes(32).toString('hex');
  updateEnvironment({
    ...webhookEnvironment,
    DISCORD_EVENT_SECRET: eventSecret,
    DISCORD_GITHUB_WEBHOOK_SECRET: githubSecret,
  });
  writeDiscordConfig({ ...workingConfig, webhooks });

  console.info('\nListenGeet Discord setup report');
  console.info(`Server: ${guild.name} (${guild.id})`);
  console.info(`Roles: ${roleDefinitions.length}; categories: ${categories.length}; channels: ${channels.length}`);
  console.info(`Webhooks: ${Object.keys(webhooks).length}; AutoMod rules: ${Object.keys(autoModRules).length}; slash commands: ${slashCommands.length}`);
  if (!moderationSettings.blockedDomains.length)
    console.info('Manual: no blocked-link domains configured; native AutoMod spam and mention rules are enabled.');
  for (const line of report) console.info(`- ${line}`);
  console.info(`\nGenerated local config: apps/discord/.discord-config.json`);
  console.info('Generated signing secrets are saved to apps/discord/.env; they are not printed.');
  console.info('Copy DISCORD_EVENT_SECRET and DISCORD_GITHUB_WEBHOOK_SECRET to the bot host and GitHub webhook configuration.');
  console.info('No credentials or webhook tokens are printed.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((error) => {
    console.error('[discord setup] failed:', error instanceof Error ? error.message : 'unknown error');
    process.exitCode = 1;
  });
}
