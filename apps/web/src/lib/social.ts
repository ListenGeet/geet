export const socialProfiles = [
  {
    label: 'GitHub',
    url: process.env.NEXT_PUBLIC_GITHUB_URL ?? 'https://github.com/listengeet/geet',
  },
  {
    label: 'Discord',
    url: process.env.NEXT_PUBLIC_DISCORD_URL ?? 'https://discord.gg/FxcvHsbjf7',
  },
  {
    label: 'Reddit',
    url: process.env.NEXT_PUBLIC_REDDIT_URL ?? 'https://www.reddit.com/r/listengeet/',
  },
  { label: 'Facebook', url: process.env.NEXT_PUBLIC_FACEBOOK_URL },
  {
    label: 'Instagram',
    url: process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? 'https://www.instagram.com/listengeet.official',
  },
  {
    label: 'YouTube',
    url: process.env.NEXT_PUBLIC_YOUTUBE_URL ?? 'https://www.youtube.com/@listengeet.official',
  },
  { label: 'X', url: process.env.NEXT_PUBLIC_X_URL ?? 'https://x.com/listengeet' },
  { label: 'LinkedIn', url: process.env.NEXT_PUBLIC_LINKEDIN_URL },
].filter((profile): profile is { label: string; url: string } => Boolean(profile.url));
