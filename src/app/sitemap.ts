import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://yawp-psi.vercel.app';

export default function sitemap(): MetadataRoute.Sitemap {
  return ['', '/token', '/leaderboard', '/signup', '/login', '/terms', '/privacy'].map((path) => ({ url: SITE + path, changeFrequency: 'daily' as const }));
}
