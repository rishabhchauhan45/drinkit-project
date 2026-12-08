import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'DrinkIt — 12-Min Express Drinks & Snacks',
    short_name: 'DrinkIt',
    description: 'Quick-commerce delivery for chilled drinks, mixers, and snacks.',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#070d16',
    theme_color: '#070d16',
    orientation: 'portrait-primary',
    categories: ['food', 'shopping'],
    icons: [
      {
        src: '/icons/icon-192x192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512x512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
