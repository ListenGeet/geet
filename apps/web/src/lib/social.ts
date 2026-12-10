export const socialProfiles = [
  { label: 'GitHub', url: 'https://github.com/listengeet/geet' },
  { label: 'Reddit', url: 'https://www.reddit.com/r/listengeet/' },
  { label: 'Facebook', url: process.env.NEXT_PUBLIC_FACEBOOK_URL },
  { label: 'Instagram', url: process.env.NEXT_PUBLIC_INSTAGRAM_URL },
  { label: 'YouTube', url: process.env.NEXT_PUBLIC_YOUTUBE_URL },
  { label: 'X', url: process.env.NEXT_PUBLIC_X_URL },
  { label: 'LinkedIn', url: process.env.NEXT_PUBLIC_LINKEDIN_URL },
].filter((profile): profile is { label: string; url: string } => Boolean(profile.url));
