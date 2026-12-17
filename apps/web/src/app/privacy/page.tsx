import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Privacy',
  description:
    'Learn what information ListenGeet stores, which service providers help run the service, and how to manage preferences or request account and data deletion.',
  alternates: { canonical: '/privacy', languages: { en: '/privacy', 'x-default': '/privacy' } },
  openGraph: {
    title: 'Privacy',
    description:
      'Learn what information ListenGeet stores, which service providers help run the service, and how to manage preferences or request account and data deletion.',
    url: '/privacy',
    siteName: 'ListenGeet',
    type: 'article',
  },
  twitter: {
    card: 'summary',
    title: 'Privacy',
    description:
      'Learn what information ListenGeet stores, which service providers help run the service, and how to manage preferences or request account and data deletion.',
  },
};
export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <h1>Privacy</h1>
      <p>
        Last updated November 2026. This draft explains what ListenGeet stores and how to request
        deletion.
      </p>
      <h2>Information we store</h2>
      <p>
        ListenGeet stores account and profile details, favourites, playlists, play history for up to
        12 months, messages, device details, and push tokens when you choose to enable
        notifications. We do not show private listening history or email on public profiles.
      </p>
      <h2>Reports and email logs</h2>
      <p>
        Copyright reports keep the contact email and claim details you submit, even after you delete
        your account. Reports are not automatically deleted. Email delivery logs are kept for up to
        90 days. They contain no email address or message body, and the account link is removed when
        you delete your account.
      </p>
      <h2>Service providers</h2>
      <p>
        ListenGeet uses Clerk for sign-in, Supabase for account and catalogue data, Backblaze for
        audio storage, Vercel for hosting, Cloudflare for DNS and delivery, and NVIDIA when a person
        uses the assistant.
      </p>
      <h2>Your choices</h2>
      <p>
        You can change profile details and notification preferences in your account. Contact
        ListenGeet to request account and data deletion. You can ask us to delete a copyright report
        by emailing privacy@listengeet.com. Some reports may need to be kept for legal reasons.
      </p>
      <h2>Children</h2>
      <p>ListenGeet is not for children under 13.</p>
      <h2>Contact</h2>
      <p>
        Privacy questions: <a href="mailto:privacy@listengeet.com">privacy@listengeet.com</a>.
      </p>
    </main>
  );
}
