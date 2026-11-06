import type { Metadata } from 'next';
import { LEGAL } from '@/lib/legal';

export const metadata: Metadata = {
  title: 'Copyright & Takedown',
  description: 'How to report infringing content on Geet, and how to reach the Grievance Officer.',
};

export default function CopyrightPage() {
  const { email, grievanceOfficer: go } = LEGAL;
  return (
    <>
      <h1>Copyright &amp; takedown</h1>
      <p>
        Last updated {LEGAL.updated}. {LEGAL.service} respects creators and rights holders and acts on valid
        complaints.
      </p>

      <h2>Report infringing content</h2>
      <p>
        If you own or control rights in a song, cover art or lyrics on {LEGAL.service} and did not authorise
        its use, email <a href={`mailto:${email.copyright}`}>{email.copyright}</a> with:
      </p>
      <ul>
        <li>your name, role and contact details (and the rights holder’s name if you act for them);</li>
        <li>the work you own, and proof of ownership or authority;</li>
        <li>the link or song title and artist of each item on {LEGAL.service};</li>
        <li>a statement that you believe in good faith the use is not authorised;</li>
        <li>a statement that the information is accurate and you are authorised to act.</li>
      </ul>
      <p>
        Signed-in users can also press <strong>Report</strong> on any song.
      </p>

      <h2>What we do</h2>
      <p>
        We review rights complaints within {LEGAL.takedownHours} hours. Where a complaint is valid we remove
        the audio from storage and the song from the catalogue. Already-issued playback links can keep working
        for up to 2 hours. We log each action and may remove the accounts of repeat infringers. We keep your
        contact details only as long as needed to handle the complaint.
      </p>

      <h2>If your content was removed</h2>
      <p>
        If you believe a removal was a mistake, email{' '}
        <a href={`mailto:${email.copyright}`}>{email.copyright}</a> with the song and why you have the right
        to share it. We will review it and may restore it, or ask the complainant to respond.
      </p>

      <h2 id="grievance">Grievance Officer</h2>
      <p>
        Complaints about content, accounts or privacy can be sent to our Grievance Officer under the
        Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.
      </p>
      <ul>
        <li>Name: {go.name}</li>
        {go.address && <li>Address: {go.address}</li>}
        <li>
          Email: <a href={`mailto:${email.grievance}`}>{email.grievance}</a>
        </li>
      </ul>
      <p>
        We acknowledge complaints within {LEGAL.grievanceAckHours} hours and aim to resolve them within{' '}
        {LEGAL.grievanceResolveDays} days.
      </p>
    </>
  );
}
