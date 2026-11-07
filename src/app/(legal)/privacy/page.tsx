import type { Metadata } from 'next';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'What Geet collects, why, who processes it, and how to delete it.',
};

export default function PrivacyPage() {
  const { email } = LEGAL;
  return (
    <>
      <h1>Privacy Policy</h1>
      <p>
        Last updated {LEGAL.updated}. This explains what {LEGAL.service} ({LEGAL.site}) collects and why.
      </p>

      <h2>What we collect</h2>
      <ul>
        <li>
          <strong>Account:</strong> your name, email address, profile picture and sign-in method, from our
          sign-in provider. We store a display name and username for your profile.
        </li>
        <li>
          <strong>Listening data:</strong> songs you play, favourites, history, playlists, downloads for
          offline use, and the language and artist choices you make in setup. This powers recommendations.
        </li>
        <li>
          <strong>Social data:</strong> friend requests, messages between friends, jam sessions and which
          friends are online.
        </li>
        <li>
          <strong>Uploads:</strong> audio and cover art you upload, and tags read from the files.
        </li>
        <li>
          <strong>Technical data:</strong> IP address, browser and device type, and error reports, used to
          keep the service secure and working. If you enable notifications, a push token for your device.
        </li>
      </ul>
      <p>
        We do not store your age or date of birth. We do not sell your data and we do not run advertising
        trackers.
      </p>

      <h2>How we use it</h2>
      <p>
        To run the service, play music, recommend songs, let friends listen and chat together, prevent abuse
        and enforce our Terms, fix errors, and answer your requests.
      </p>

      <h2>Who processes it for us</h2>
      <ul>
        <li>Clerk: sign-in and accounts (web).</li>
        <li>Google Firebase Authentication: sign-in for the Android app.</li>
        <li>Supabase: database, realtime messaging and, in some setups, file storage.</li>
        <li>Backblaze B2 and Cloudflare: audio and image storage and delivery, where enabled.</li>
        <li>Vercel: hosting and request logs.</li>
        <li>Sentry: error monitoring. Reports are stripped of cookies, IP address and user details.</li>
        <li>An AI model provider (OpenAI-compatible API): the Assistant, see below.</li>
      </ul>
      <p>
        These providers may process data outside India. We choose providers that publish security and privacy
        terms.
      </p>

      <h2>The AI assistant</h2>
      <p>
        When you use the Assistant, your message and some listening context (for example recent songs,
        favourites and artists) are sent to a third-party AI provider to produce an answer. Do not enter
        anything sensitive. Usage is limited per user per day.
      </p>

      <h2>Cookies and local storage</h2>
      <p>
        We use cookies and local storage that are needed to keep you signed in, remember settings, cache the
        catalogue and keep downloaded songs available offline. We do not use advertising cookies.
      </p>

      <h2>How long we keep it</h2>
      <p>
        Account and listening data are kept while your account exists. Messages and history may be removed
        sooner by routine clean-up. Backups are kept for a limited period. Takedown records are kept as long
        as needed to show we acted.
      </p>

      <h2>Your rights and choices</h2>
      <p>
        You can access, correct, export or delete your data, and withdraw consent for notifications at any
        time. Email <a href={`mailto:${email.privacy}`}>{email.privacy}</a> from the address on your account
        and we will act on it. Account deletion removes your profile, playlists, favourites, history and
        messages, except what we must keep by law or to handle abuse. You may also complain to our{' '}
        <a href="/copyright#grievance">Grievance Officer</a>.
      </p>

      <h2>Children</h2>
      <p>
        {LEGAL.service} is for people aged {LEGAL.minAge} and over. If you believe a younger child has an
        account, email us and we will remove it.
      </p>

      <h2>Security</h2>
      <p>
        Traffic is encrypted, audio is served through short-lived signed links, and database access is
        restricted by row-level rules. No system is perfectly secure; tell us at{' '}
        <a href={`mailto:${email.support}`}>{email.support}</a> if you find a problem.
      </p>

      <h2>Changes</h2>
      <p>
        We will update this page and its date when practices change. Material changes will be announced in the
        app.
      </p>
    </>
  );
}
