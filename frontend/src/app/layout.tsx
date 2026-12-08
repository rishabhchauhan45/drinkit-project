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
    default: 'DrinkIt — Premium Alcohol & Snacks Delivery in 12 Mins',
    template: '%s | DrinkIt',
  },
  description:
    'Get premium alcohol, craft beers, wines, spirits, and snacks delivered to your doorstep in 12 minutes. Fast, reliable, and compliant delivery.',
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
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
