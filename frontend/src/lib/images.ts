import type { SyntheticEvent } from 'react';

export const CATEGORY_IMAGE_MAP: Record<string, string> = {
  WHISKEY: 'https://i.pinimg.com/736x/5f/90/da/5f90da480d9c0e0f84f1955ea7c98e50.jpg',
  BEER: 'https://i.pinimg.com/736x/1c/b0/1d/1cb01d71a4e0ce1dc227ed10ffe2de97.jpg',
  WINE: 'https://i.pinimg.com/736x/40/c7/36/40c73645274725de69af9c27f8d04a3d.jpg',
  VODKA: 'https://i.pinimg.com/736x/af/3a/27/af3a278e9fecf6667f7ea637245b6b01.jpg',
  GIN: 'https://i.pinimg.com/1200x/c1/37/0c/c1370cd7992c7df1dd77ef5d86f9b528.jpg',
  RUM: 'https://i.pinimg.com/736x/af/e5/13/afe513b868fac9a117ecba7794eb5810.jpg',
  MIXERS: 'https://i.pinimg.com/736x/0b/2e/ca/0b2eca549b25854f1985d96cfc3e54a8.jpg',
  SNACKS: 'https://i.pinimg.com/736x/d2/11/e1/d211e1bc2426e5e00a58b2723d492893.jpg',
};

export const HERO_BANNER_IMAGE =
  'https://i.pinimg.com/736x/9c/5d/45/9c5d45847e56f5b03b15bbc7519a723e.jpg';

export const AMBIENT_BG_IMAGE =
  'https://i.pinimg.com/736x/02/95/d5/0295d5ed7f9ad2ae02a443988118e03f.jpg';

export const SAFE_FALLBACK_IMAGE = '/fallback-drink.svg';

/**
 * Prevents broken image icons across <img> tags with a two-step fallback guard
 * (primary image -> category/secondary fallback -> SAFE_FALLBACK_IMAGE).
 */
export function handleImageError(
  e: SyntheticEvent<HTMLImageElement>,
  fallback: string = SAFE_FALLBACK_IMAGE
) {
  const img = e.currentTarget;
  if (fallback && fallback !== SAFE_FALLBACK_IMAGE && img.dataset.fallbackStage !== '1' && img.dataset.fallbackStage !== '2') {
    img.dataset.fallbackStage = '1';
    img.src = fallback;
    return;
  }
  if (img.dataset.fallbackStage === '2') return;
  img.dataset.fallbackStage = '2';
  img.src = SAFE_FALLBACK_IMAGE;
}
