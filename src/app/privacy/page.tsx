import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';

export const metadata: Metadata = { title: 'Privacy' };

export default function Privacy() {
  return (
    <LegalPage title="Privacy policy" updated="December 28, 2026">
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: display name, handle, and your email address if you sign up with one.</li>
          <li>Your password, stored only as a salted hash. We cannot read it.</li>
          <li>Your public Solana wallet address, if you link one. Never a seed phrase or private key.</li>
          <li>What you create: posts, attachments, comments, likes, reposts, bookmarks, follows, mutes, reports and direct messages.</li>
          <li>Activity records: points, XP, streaks, missions and achievements.</li>
          <li>Security data: a session cookie that keeps you logged in, and a scrambled version of your network address used to limit sign-ups and login attempts.</li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <p>To run the service, show your public profile and posts, calculate points, prevent spam and abuse, and, once payouts open, send rewards to your linked wallet. We do not sell your data and we do not use advertising trackers.</p>
      </section>
      <section>
        <h2>What is public</h2>
        <p>Your profile, posts, comments, follower counts, level and leaderboard position are visible to anyone. Your email address, bookmarks, mutes, reports and direct messages are not public. Direct messages are stored on our servers and are not end-to-end encrypted; moderators may review reported content.</p>
      </section>
      <section>
        <h2>Who processes it</h2>
        <p>Yawp runs on Vercel (hosting) and Neon (database), which process data on our behalf. Wallet apps and blockchains you use are separate services with their own policies, and anything written to a blockchain is public and permanent.</p>
      </section>
      <section>
        <h2>Cookies</h2>
        <p>Yawp uses one essential cookie to keep you logged in, and your browser’s local storage to remember your theme. There are no advertising or analytics cookies.</p>
      </section>
      <section>
        <h2>Your choices</h2>
        <p>You can edit your profile, delete your own posts, unlink your wallet and log out at any time. To request a copy of your data or the deletion of your account, message the official @yawp account. Some records may be kept where the law requires it or to prevent abuse.</p>
      </section>
      <section>
        <h2>Age and changes</h2>
        <p>Yawp is for people aged 18 and over. We may update this policy and will change the date at the top when we do.</p>
      </section>
    </LegalPage>
  );
}
