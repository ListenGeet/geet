/** Contact points and dates shown on the legal pages. Edit here; the pages read from this one file. */
export const LEGAL = {
  service: 'Geet',
  site: 'listengeet.com',
  updated: '6 November 2026',
  minAge: 13,
  email: {
    support: 'support@listengeet.com',
    privacy: 'privacy@listengeet.com',
    copyright: 'copyright@listengeet.com',
    grievance: 'grievance@listengeet.com',
  },
  /** Set GRIEVANCE_OFFICER_NAME / GRIEVANCE_OFFICER_ADDRESS in the environment (read at build time). */
  grievanceOfficer: {
    name: process.env.GRIEVANCE_OFFICER_NAME?.trim() || 'Grievance Officer, Geet',
    address: process.env.GRIEVANCE_OFFICER_ADDRESS?.trim() || '',
  },
  takedownHours: 24,
  grievanceAckHours: 24,
  grievanceResolveDays: 15,
} as const;

export const LEGAL_LINKS = [
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/copyright', label: 'Copyright & takedown' },
] as const;
