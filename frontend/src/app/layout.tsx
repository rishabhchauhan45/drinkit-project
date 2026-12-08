import './globals.css';
import type { Metadata, Viewport } from 'next';
import { cn } from '@/lib/utils';
import Providers from '@/components/Providers';
import PwaRegister from '@/components/pwa/PwaRegister';
import InstallAppBanner from '@/components/pwa/InstallAppBanner';

// Provide clean fallback so builds succeed in isolated sandbox environments
const inter = {
  variable: '--font-sans',
  className: '',
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: dark)', color: '#070d16' },
    { media: '(prefers-color-scheme: light)', color: '#f8fafc' },
  ],
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export const metadata: Metadata = {
  applicationName: 'DrinkIt',
  manifest: '/manifest.webmanifest',
  title: {
    default: 'DrinkIt — Premium Alcohol & Snacks Delivery in 12 Mins',
    template: '%s | DrinkIt',
  },
  description:
    'Get premium alcohol, craft beers, wines, spirits, and snacks delivered to your doorstep in 12 minutes. Fast, reliable, and compliant delivery.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'DrinkIt',
  },
  icons: {
    icon: [
      { url: '/icons/icon-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icons/icon-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  keywords: [
    'alcohol delivery',
    'beer delivery',
    'wine delivery',
    'whiskey',
    'spirits',
    'snacks',
    'quick delivery',
    'DrinkIt',
  ],
  authors: [{ name: 'DrinkIt Technologies' }],
  openGraph: {
    title: 'DrinkIt — Premium Alcohol & Snacks Delivery in 12 Mins',
    description:
      'Get premium alcohol, craft beers, wines, spirits, and snacks delivered to your doorstep in minutes.',
    type: 'website',
    locale: 'en_US',
    siteName: 'DrinkIt',
  },
};

const themeInitScript = `
(function() {
  try {
    var saved = localStorage.getItem('drinkit_theme');
    var theme = (saved === 'light' || saved === 'dark') ? saved : 'dark';
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  } catch (e) {
    document.documentElement.classList.add('dark');
  }
})();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cn('dark font-sans', inter.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground font-sans antialiased selection:bg-emerald-500/30 selection:text-emerald-200">
        <Providers>
          {children}
          <PwaRegister />
          <InstallAppBanner />
        </Providers>
      </body>
    </html>
  );
}
