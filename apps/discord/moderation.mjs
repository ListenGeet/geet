const MAX_TIMEOUT_SECONDS = 2_419_200;

function integerSetting(value, defaultValue, minimum, maximum, name) {
  const parsed = value === undefined || value === '' ? defaultValue : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < minimum || parsed > maximum)
    throw new Error(`${name} must be an integer from ${minimum} to ${maximum}.`);
  return parsed;
}

function blockedDomainsSetting(value) {
  if (!value) return [];
  const domains = value
    .split(',')
    .map((domain) => domain.trim().toLowerCase())
    .filter(Boolean);
  if (domains.length > 100) throw new Error('DISCORD_AUTOMOD_BLOCKED_DOMAINS accepts at most 100 domains.');
  for (const domain of domains) {
    if (domain.length > 58)
      throw new Error('Blocked domains must be no longer than 58 characters for Discord AutoMod.');
    let parsed;
    try {
      parsed = new URL(`https://${domain}`);
    } catch {
      throw new Error(`Invalid blocked domain in DISCORD_AUTOMOD_BLOCKED_DOMAINS: ${domain}`);
    }
    if (
      parsed.hostname !== domain ||
      parsed.pathname !== '/' ||
      parsed.search ||
      parsed.hash ||
      parsed.username ||
      parsed.password
    )
      throw new Error(`Blocked domains must be host names only: ${domain}`);
  }
  return [...new Set(domains)];
}

function escalationSetting(value) {
  const raw = value || '60,300,900';
  const values = raw.split(',').map((item) => Number(item.trim()));
  if (
    !values.length ||
    values.some(
      (seconds) =>
        !Number.isSafeInteger(seconds) ||
        seconds < 30 ||
        seconds > MAX_TIMEOUT_SECONDS,
    ) ||
    values.some((seconds, index) => index > 0 && seconds <= values[index - 1])
  )
    throw new Error(
      `DISCORD_ESCALATION_TIMEOUTS_SECONDS must be increasing integers from 30 to ${MAX_TIMEOUT_SECONDS}.`,
    );
  return values;
}

export function moderationConfigFromEnv(env = process.env) {
  return {
    mentionLimit: integerSetting(
      env.DISCORD_AUTOMOD_MENTION_LIMIT,
      5,
      1,
      50,
      'DISCORD_AUTOMOD_MENTION_LIMIT',
    ),
    violationWindowMs:
      integerSetting(
        env.DISCORD_VIOLATION_WINDOW_SECONDS,
        3600,
        60,
        86_400,
        'DISCORD_VIOLATION_WINDOW_SECONDS',
      ) * 1000,
    escalationTimeoutsSeconds: escalationSetting(
      env.DISCORD_ESCALATION_TIMEOUTS_SECONDS,
    ),
    blockedDomains: blockedDomainsSetting(env.DISCORD_AUTOMOD_BLOCKED_DOMAINS),
  };
}

export function escalationTimeoutSeconds(violationCount, configuredTimeouts) {
  if (violationCount < 2) return null;
  return configuredTimeouts[Math.min(violationCount - 2, configuredTimeouts.length - 1)];
}
