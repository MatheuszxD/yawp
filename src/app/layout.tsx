import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import './globals.css';
import { Providers } from './providers';

const SITE = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.yawpsocial.fun';
const DESCRIPTION = 'The social network built to share its token’s fees with the people who post, reply and show up.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: 'Yawp. Loud pays.', template: '%s | Yawp' },
  description: DESCRIPTION,
  applicationName: 'Yawp',
  alternates: { canonical: '/' },
  openGraph: { title: 'Yawp. Loud pays.', description: DESCRIPTION, url: SITE, siteName: 'Yawp', type: 'website' },
  twitter: { card: 'summary_large_image', title: 'Yawp. Loud pays.', description: DESCRIPTION },
};
export const viewport: Viewport = { themeColor: '#0F0926', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="grain min-h-screen">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
