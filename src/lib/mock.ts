import type { Comment, Conversation, Notification, Payout, Post, User } from './types';
import { rng } from './utils';

/** All data in this file is invented for the prototype. Nothing here reflects real accounts or payments. */

const H = 3600_000;
const now = Date.now();

const u = (id: string, handle: string, name: string, bio: string, seed: number, level: number, reputation: number, followers: number, points: number, badges: string[], verified = false): User =>
  ({ id, handle, name, bio, seed, banner: seed * 7 + 3, level, reputation, followers, following: 120 + (seed % 400), badges, joined: '2026-0' + ((seed % 8) + 1) + '-12', verified, points });

export const MOCK_USERS: User[] = [
  u('u1', 'marisol', 'Marisol Vega', 'Field recordist. I post sounds you can read.', 11, 14, 96, 48200, 9120, ['og', 'top10'], true),
  { ...u('u2', 'okonkwo', 'Dayo Okonkwo', 'Explains markets with kitchen metaphors.', 23, 12, 91, 31800, 8440, ['top10', 'builder'], true), avatar: '/avatars/okonkwo.jpg' },
  { ...u('u3', 'tinybanger', 'tiny banger', 'One sentence. No notes.', 37, 11, 88, 27400, 7985, ['top10']), avatar: '/avatars/tinybanger.jpg' },
  u('u4', 'hanae', 'Hanae Mori-Lind', 'Type designer. Opinions about the letter g.', 41, 10, 93, 19650, 6610, ['og']),
  u('u5', 'rustbelt', 'Rust Belt Ray', 'Bike repair, union history, soup.', 58, 9, 85, 12100, 5320, ['streak30']),
  u('u6', 'solmate', 'Inês Carvalho', 'Solana dev. Ships on Fridays, regrets on Mondays.', 62, 9, 90, 15800, 5105, ['builder', 'mod'], true),
  u('u7', 'quietriot', 'Quiet Riot Club', 'A book club that got out of hand.', 74, 8, 82, 8900, 4420, ['streak30']),
  u('u8', 'zuzu', 'Zuzana Petrak', 'Illustrator. Mostly frogs.', 89, 7, 87, 22300, 3980, ['og']),
  { ...u('u9', 'ledgerlad', 'Kofi Mensah', 'Reads the fee reports so you do not have to.', 97, 7, 94, 6400, 3310, ['mod']), avatar: '/avatars/ledgerlad.jpg' },
  u('u10', 'nightbus', 'night bus', 'Overheard on public transport.', 103, 6, 79, 14700, 2875, []),
  u('u11', 'pilar', 'Pilar Antunes', 'Learning to cook, loudly.', 115, 3, 64, 940, 610, ['newcomer']),
];

const p = (id: string, authorId: string, hoursAgo: number, text: string, likes: number, reposts: number, comments: number, tags: string[], media?: Post['media']): Post =>
  ({ id, authorId, text, media, createdAt: now - hoursAgo * H, likes, reposts, comments, tags });

export const MOCK_POSTS: Post[] = [
  p('p1', 'u3', 0.3, 'the group chat is a newspaper with one subscriber', 4821, 902, 211, []),
  p('p2', 'u1', 0.8, 'Recorded a tram depot at 5am. Forty tons of steel waking up sounds exactly like a whale clearing its throat. #fieldnotes', 2310, 418, 96, ['fieldnotes'], { type: 'image', seed: 12 }),
  p('p3', 'u9', 1.4, 'Epoch 13 fee report is up. The project received 388.2 SOL in fees, half went to the pool, 1,912 accounts were paid. The other half is itemised line by line. This is the part I actually joined for. #openbooks', 1604, 377, 142, ['openbooks']),
  p('p4', 'u2', 2.1, 'Liquidity is soup stock. Nobody orders it, nothing tastes right without it, and you only notice when the pot is empty. #explainit', 3127, 640, 188, ['explainit']),
  p('p5', 'u8', 3.2, 'frog of the day has a job interview', 5412, 1203, 240, ['frogoftheday'], { type: 'gif', seed: 31 }),
  p('p6', 'u6', 4.0, 'Reminder that a wallet popup asking for your seed phrase is never a wallet popup. Yawp only ever asks you to sign a message. #staysafe', 2788, 1120, 74, ['staysafe']),
  p('p7', 'u4', 5.5, 'The double-storey g is a tiny piece of architecture and I will not be taking questions.', 1890, 265, 131, ['type'], { type: 'image', seed: 44 }),
  p('p8', 'u10', 6.2, '"I am not saying he is wrong, I am saying he is wrong in a way that is hard to prove." Route 38, top deck.', 3975, 811, 102, ['overheard']),
  p('p9', 'u5', 8.0, 'Fixed a 1974 three-speed today. Filmed the first shift after forty years of silence. #explainit', 1422, 190, 67, ['explainit'], { type: 'video', seed: 53 }),
  p('p10', 'u7', 10.5, 'This month we are reading something short so that everyone can pretend to have finished it. #bookclub', 986, 122, 88, ['bookclub']),
  p('p11', 'u11', 12.0, 'made rice without burning it. accepting congratulations', 412, 21, 59, []),
  p('p12', 'u2', 20.0, 'A fee is a toll. The question worth asking is who collects it and whether the road gets repaired. #openbooks', 2204, 512, 93, ['openbooks']),
  p('p13', 'u1', 26.0, 'Rain on a tin roof, 48 seconds, no edits. #fieldnotes', 1740, 301, 45, ['fieldnotes'], { type: 'video', seed: 77 }),
  p('p14', 'u3', 30.0, 'every app is a slot machine except the calculator, which is honest', 6120, 1490, 305, []),
];

export const MOCK_COMMENTS: Comment[] = [
  { id: 'c1', postId: 'p1', authorId: 'u10', text: 'and the letters page is just one guy', createdAt: now - 0.2 * H, likes: 212 },
  { id: 'c2', postId: 'p1', authorId: 'u7', text: 'We resemble this remark.', createdAt: now - 0.1 * H, likes: 64 },
  { id: 'c3', postId: 'p3', authorId: 'u2', text: 'Itemised spending is the whole pitch. Keep these coming.', createdAt: now - 1.1 * H, likes: 141 },
  { id: 'c4', postId: 'p4', authorId: 'u5', text: 'Soup metaphors are the only finance content I can follow.', createdAt: now - 1.9 * H, likes: 88 },
  { id: 'c5', postId: 'p6', authorId: 'u9', text: 'Pinning this in the newcomers channel.', createdAt: now - 3.5 * H, likes: 53 },
  { id: 'c6', postId: 'p5', authorId: 'u4', text: 'He got the job. I can tell.', createdAt: now - 3 * H, likes: 301 },
];

export const MOCK_TRENDS = [
  { tag: 'explainit', posts: 18400, note: 'Weekly competition' },
  { tag: 'openbooks', posts: 9210, note: 'Fee reports' },
  { tag: 'frogoftheday', posts: 7730, note: 'Art' },
  { tag: 'fieldnotes', posts: 5120, note: 'Sound' },
  { tag: 'staysafe', posts: 3980, note: 'Security' },
  { tag: 'overheard', posts: 3410, note: 'Daily life' },
  { tag: 'bookclub', posts: 2260, note: 'Reading' },
];

export const MOCK_NOTIFICATIONS: Notification[] = [
  { id: 'n1', type: 'reward', text: 'Epoch 13 closed. Your share was credited to your balance.', createdAt: now - 20 * H, read: false },
  { id: 'n2', type: 'follow', actorId: 'u6', text: 'followed you', createdAt: now - 5 * H, read: false },
  { id: 'n3', type: 'system', text: 'Welcome to Yawp. Finish today’s missions to start your streak.', createdAt: now - 30 * H, read: true },
];

export const MOCK_CONVERSATIONS: Conversation[] = [
  { id: 'd1', userId: 'u6', unread: 1, messages: [
    { id: 'm1', fromMe: false, text: 'Saw you just joined. If a site ever asks for your seed phrase, close the tab.', createdAt: now - 4 * H },
    { id: 'm2', fromMe: false, text: 'Otherwise welcome, it is loud in here.', createdAt: now - 4 * H + 30000 },
  ] },
  { id: 'd2', userId: 'u8', unread: 0, messages: [
    { id: 'm3', fromMe: false, text: 'Do you take frog requests? Asking for a frog.', createdAt: now - 28 * H },
  ] },
];

export const MOCK_REPLIES = ['Ha, fair.', 'Say more?', 'Agreed, loudly.', 'Sending you a frog about it.', 'That is going in the group chat newspaper.'];

export const MOCK_PAYOUTS: Payout[] = [13, 12, 11, 10, 9].map((epoch, i) => {
  const r = rng(epoch * 13);
  return { id: 'pay' + epoch, epoch, amountSol: +(0.04 + r() * 0.09).toFixed(4), points: 300 + Math.floor(r() * 500), createdAt: now - (i * 7 + 1) * 24 * H, ref: 'MOCK-TX-' + (epoch * 7919).toString(36).toUpperCase() };
});

/** 30 days of activity for charts. The last entry is replaced with live numbers in the dashboard. */
export const MOCK_SERIES = Array.from({ length: 30 }, (_, i) => {
  const r = rng(i + 400);
  const d = new Date(now - (29 - i) * 24 * H);
  const points = Math.round(40 + r() * 110 + i * 2.2);
  return { day: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), points, engagement: Math.round(points * (0.3 + r() * 0.4)) };
});

/** Past epochs for the token page. */
export const MOCK_DISTRIBUTIONS = [13, 12, 11, 10, 9, 8].map((epoch) => {
  const r = rng(epoch * 31);
  const fees = +(220 + r() * 190).toFixed(1);
  return { epoch, feesSol: fees, recipients: 1200 + Math.floor(r() * 900), ref: 'MOCK-TX-' + (epoch * 104729).toString(36).toUpperCase() };
});
