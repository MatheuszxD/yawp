import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/bricolage-grotesque/index.css';
import '@fontsource-variable/instrument-sans/index.css';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Yawp. Loud pays.',
  description: 'A social network that shares the fees it receives with the people who make it worth opening.',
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
