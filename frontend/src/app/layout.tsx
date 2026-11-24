import './globals.css';
import type { Metadata } from 'next';
import { cn } from '@/lib/utils';
import Providers from '@/components/Providers';

// Provide clean fallback so builds succeed in isolated sandbox environments
const inter = {
  variable: '--font-sans',
  className: '',
};

export const metadata: Metadata = {
  title: {
    default: 'DrinkIt — Premium Alcohol & Snacks Delivery',
    template: '%s | DrinkIt',
  },
  description:
    'Get premium alcohol, craft beers, wines, spirits, and snacks delivered to your doorstep in minutes. Fast, reliable, and compliant delivery.',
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
    title: 'DrinkIt — Premium Alcohol & Snacks Delivery',
    description:
      'Get premium alcohol, craft beers, wines, spirits, and snacks delivered to your doorstep in minutes.',
    type: 'website',
    locale: 'en_US',
    siteName: 'DrinkIt',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cn('font-sans', inter.variable)}>
      <body className="min-h-screen bg-background font-sans antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
