import type { Metadata } from 'next';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: 'The rules for using Geet, including uploads, conduct and takedowns.',
};

export default function TermsPage() {
  const { email } = LEGAL;
  return (
    <>
      <h1>Terms of Use</h1>
      <p>
        Last updated {LEGAL.updated}. By creating an account or using {LEGAL.service} you agree to these terms
        and to our <a href="/privacy">Privacy Policy</a>.
      </p>

      <h2>Who can use Geet</h2>
      <p>
        You must be at least {LEGAL.minAge} years old. You are responsible for your account and for keeping
        your sign-in secure.
      </p>

      <h2>Your conduct</h2>
      <p>You agree not to:</p>
      <ul>
        <li>upload or share anything you do not own or have permission to share;</li>
        <li>
          harass, threaten, impersonate or spam other people, or send unlawful, hateful or sexually explicit
          content;
        </li>
        <li>
          copy, scrape or redistribute the catalogue, bypass limits, or attempt to download music outside the
          app’s features;
        </li>
        <li>probe, overload or break the service, or access accounts or data that are not yours.</li>
      </ul>

      <h2>Music and uploads</h2>
      <p>
        You keep ownership of what you upload. You give {LEGAL.service} permission to store it, convert it,
        and stream it to listeners as you choose, for as long as it is on the service. When you upload, you
        confirm you own the content or have the rights holder’s permission. Playback is for personal
        listening; downloads for offline use stay inside the app and expire.
      </p>

      <h2>Removal and enforcement</h2>
      <p>
        We may remove content, limit features or close accounts that break these terms or the law, and we
        remove content after valid rights complaints. Repeat infringers lose their accounts. See{' '}
        <a href="/copyright">Copyright &amp; takedown</a>.
      </p>

      <h2>AI assistant</h2>
      <p>
        Answers can be wrong. Do not rely on them for important decisions. See the Privacy Policy for what the
        assistant shares with its provider.
      </p>

      <h2>Service and liability</h2>
      <p>
        {LEGAL.service} is provided “as is” and may change, pause or stop. To the extent the law allows, we
        are not liable for indirect or consequential losses, or for content posted by users. Nothing in these
        terms limits rights you have under Indian consumer law.
      </p>

      <h2>Law and disputes</h2>
      <p>
        These terms are governed by the laws of India. Disputes are first raised with us; see the Grievance
        Officer on the <a href="/copyright#grievance">Copyright &amp; takedown</a> page.
      </p>

      <h2>Contact and changes</h2>
      <p>
        Questions: <a href={`mailto:${email.support}`}>{email.support}</a>. We may update these terms;
        continuing to use the service after a change means you accept it.
      </p>
    </>
  );
}
