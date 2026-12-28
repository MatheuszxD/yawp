import type { Metadata } from 'next';
import { LegalPage } from '@/components/legal';
import { REWARDS, TOKEN } from '@/lib/config';

export const metadata: Metadata = { title: 'Terms' };

export default function Terms() {
  return (
    <LegalPage title="Terms of use" updated="December 28, 2026">
      <section>
        <h2>Using Yawp</h2>
        <p>Yawp is a social network. By creating an account or using the site you agree to these terms. You must be at least 18 years old. You are responsible for what happens on your account and for keeping your password and wallet secure.</p>
      </section>
      <section>
        <h2>Your content</h2>
        <p>You keep ownership of what you post. You give Yawp permission to store it, show it to other people on the service and promote it within the service. Only post content you have the right to share.</p>
      </section>
      <section>
        <h2>What is not allowed</h2>
        <ul>
          <li>Spam, bots, fake accounts, or coordinating accounts to farm points.</li>
          <li>Scams, phishing, or asking anyone for a seed phrase, private key or password.</li>
          <li>Harassment, threats, hate, sexual content involving minors, or anything illegal.</li>
          <li>Impersonating another person, project or the Yawp team.</li>
          <li>Attacking, scraping or overloading the service.</li>
        </ul>
        <p className="mt-2">We may hide content, remove points, or suspend accounts that break these rules.</p>
      </section>
      <section>
        <h2>Points and rewards</h2>
        <p>Points, XP, levels and leaderboard positions are a record of activity inside Yawp. They are not money, they have no cash value, and they cannot be bought, sold or transferred.</p>
        <p className="mt-2">Yawp intends to share {REWARDS.communitySharePct}% of the fees the project actually receives from ${TOKEN.ticker} with members, split by points. Payouts are not open yet. Any future payout depends on fees actually received, may be zero, and is never guaranteed. The rules, limits and percentages may change, and we will publish changes on the site. Points removed for abuse are not restored.</p>
      </section>
      <section>
        <h2>The token</h2>
        <p>${TOKEN.ticker} is a memecoin. It is volatile and can lose all of its value. You do not need to hold it to use Yawp or to earn points. Holding it gives no ownership, no claim on revenue and no rights in Yawp. Nothing on this site is financial, investment, legal or tax advice. You are responsible for following the laws and paying the taxes that apply to you.</p>
      </section>
      <section>
        <h2>Wallets</h2>
        <p>Yawp only stores your public wallet address and asks you to sign a text message to prove you control it. Yawp never asks for a seed phrase or private key. Transactions on a blockchain cannot be reversed, and we cannot recover funds sent to a wrong address.</p>
      </section>
      <section>
        <h2>The service</h2>
        <p>Yawp is provided as it is, without warranties. It may change, have errors, or be unavailable at times. To the extent the law allows, Yawp is not liable for indirect losses or for losses from using the service, the token or third-party wallets and sites.</p>
      </section>
      <section>
        <h2>Changes and contact</h2>
        <p>We may update these terms and will change the date at the top when we do. Continuing to use Yawp after a change means you accept it. To reach the team, message the official @yawp account.</p>
      </section>
    </LegalPage>
  );
}
