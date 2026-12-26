import { publishEvent, sendToChannel, embed, text, directLink } from './messages.mjs';
import { discordRequest } from './discord-rest.mjs';
import { forumTagId } from './setup-policy.mjs';

function githubUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'github.com' ? url.toString() : undefined;
  } catch {
    return undefined;
  }
}

function githubMessage(eventName, action, data) {
  if (eventName === 'push') {
    const repo = text(data.repository?.full_name, 180);
    const branch = text(String(data.ref ?? '').replace(/^refs\/heads\//u, ''), 120);
    const commits = Array.isArray(data.commits) ? data.commits.slice(0, 5) : [];
    const list = commits.map((commit) => `• \`${text(commit.id, 8)}\` ${text(commit.message, 160)}`);
    const compare = githubUrl(data.compare);
    return {
      channel: 'contributors',
      payload: {
        embeds: [
          embed({
            title: 'New commits',
            description: `${commits.length || data.size || 0} commit(s) pushed to \`${branch}\` in ${repo}${list.length ? `\n${list.join('\n')}` : ''}`,
            url: compare,
          }),
        ],
      },
    };
  }
  if (eventName === 'pull_request') {
    const request = data.pull_request ?? {};
    const url = githubUrl(request.html_url);
    return {
      channel: 'development',
      payload: {
        embeds: [
          embed({
            title: `Pull request ${text(action, 40)} · ${text(request.title, 180)}`,
            description: `#${Number(request.number) || '?'} in ${text(data.repository?.full_name, 180)}`,
            url,
          }),
        ],
        components: directLink('View pull request', url),
      },
    };
  }
  if (eventName === 'issues') {
    const issue = data.issue ?? {};
    const labels = Array.isArray(issue.labels)
      ? issue.labels.map((label) => String(label.name ?? '').toLowerCase())
      : [];
    const channel = labels.includes('bug') ? 'bugReports' : 'featureRequests';
    const url = githubUrl(issue.html_url);
    return {
      channel,
      payload: {
        embeds: [
          embed({
            title: `Issue ${text(action, 40)} · ${text(issue.title, 180)}`,
            description: `#${Number(issue.number) || '?'} in ${text(data.repository?.full_name, 180)}`,
            url,
          }),
        ],
        components: directLink('View issue', url),
      },
    };
  }
  if (eventName === 'release' && action === 'published') {
    const release = data.release ?? {};
    const url = githubUrl(release.html_url);
    return {
      channel: 'contributors',
      payload: {
        embeds: [
          embed({
            title: `Release published · ${text(release.name || release.tag_name, 180)}`,
            description: text(data.repository?.full_name, 180),
            url,
          }),
        ],
        components: directLink('View release', url),
      },
    };
  }
  return null;
}

export function githubDelivery(eventName, data) {
  return githubMessage(eventName, data.action, data);
}

export function supportedGithubEvent(eventName, action) {
  return (
    eventName === 'push' ||
    (eventName === 'pull_request' && ['opened', 'reopened', 'closed', 'ready_for_review'].includes(action)) ||
    (eventName === 'issues' && ['opened', 'reopened'].includes(action)) ||
    (eventName === 'release' && action === 'published')
  );
}

export async function handleGithubEvent(config, eventName, data) {
  const message = githubDelivery(eventName, data);
  if (!message) return false;
  await sendToChannel(config, message.channel, message.payload);
  return true;
}

export async function handleApplicationEvent(config, event) {
  await publishEvent(config, event);
}

export async function announceStaffMessage(config, title, message, url) {
  const payload = {
    embeds: [
      embed({
        title: text(title, 180),
        description: text(message, 3000),
        url,
      }),
    ],
  };
  await sendToChannel(config, 'announcements', payload);
}

export function createSupportThread(config, member, question) {
  const channelId = config.channels?.help;
  if (!channelId) throw new Error('Discord help forum is not configured');
  const username = text(member.user?.global_name || member.user?.username || 'member', 60);
  const questionText = text(question || 'Add a brief, non-sensitive question.', 1000);
  return discordRequest(`/channels/${channelId}/threads`, {
    method: 'POST',
    body: {
      name: `Support · ${username}`.slice(0, 100),
      auto_archive_duration: 1440,
      message: {
        content: `<@${member.user.id}> opened a support thread.\n\n${questionText}\n\nDo not post passwords, personal information, or copyright documents here. Use https://listengeet.com/copyright for rights requests.`,
        allowed_mentions: { users: [member.user.id], parse: [] },
      },
    },
  });
}

export function createCommunityForumThread(config, channelKey, tagName, title, message) {
  const channelId = config.channels?.[channelKey];
  if (!channelId) throw new Error(`Discord forum ${channelKey} is not configured`);
  const tagId = forumTagId(config, channelKey, tagName);
  if (!tagId) throw new Error(`Discord forum tag "${tagName}" is not configured for ${channelKey}`);
  const safeTitle = text(title, 100).replace(/\s+/gu, ' ').trim();
  const safeMessage = text(message, 1500);
  if (!safeTitle || !safeMessage) throw new Error('A forum title and message are required.');
  return discordRequest(`/channels/${channelId}/threads`, {
    method: 'POST',
    body: {
      name: safeTitle,
      auto_archive_duration: 1440,
      applied_tags: [tagId],
      message: {
        content: safeMessage,
        allowed_mentions: { parse: [] },
      },
    },
  });
}
