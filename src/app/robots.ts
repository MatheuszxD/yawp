import type { MetadataRoute } from 'next';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://yawp-psi.vercel.app';

export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/admin', '/settings', '/messages', '/notifications', '/bookmarks'] }], sitemap: `${SITE}/sitemap.xml` };
}
