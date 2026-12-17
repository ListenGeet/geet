import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Terms of service',
  description:
    'Read the terms for using ListenGeet, including account responsibilities, music uploads, content rules, service availability, and ways to contact the team.',
  alternates: { canonical: '/terms', languages: { en: '/terms', 'x-default': '/terms' } },
  openGraph: {
    title: 'Terms of service',
    description:
      'Read the terms for using ListenGeet, including account responsibilities, music uploads, content rules, service availability, and ways to contact the team.',
    url: '/terms',
    siteName: 'ListenGeet',
    type: 'article',
  },
  twitter: {
    card: 'summary',
    title: 'Terms of service',
    description:
      'Read the terms for using ListenGeet, including account responsibilities, music uploads, content rules, service availability, and ways to contact the team.',
  },
};
export default function TermsPage() {
  return (
    <main className="legal-page">
      <h1>Terms of service</h1>
      <p>Last updated November 2026. These draft terms describe the rules for using ListenGeet.</p>
      <h2>Using ListenGeet</h2>
      <p>
        You must be at least 13 years old. Keep your account secure and provide accurate
        information. ListenGeet is free to use and may change or stop features over time.
      </p>
      <h2>Music and uploads</h2>
      <p>
        Only upload music that you own or have permission to share. You are responsible for your
        uploads. Do not upload unlawful, harmful, or infringing material. We may hide or remove
        content and restrict repeat uploaders.
      </p>
      <h2>Availability</h2>
      <p>
        ListenGeet is provided without a warranty. Listening and uploads may be unavailable during
        maintenance or service interruptions.
      </p>
      <h2>Contact</h2>
      <p>
        For questions about these terms, write to{' '}
        <a href="mailto:hello@listengeet.com">hello@listengeet.com</a>.
      </p>
    </main>
  );
}
