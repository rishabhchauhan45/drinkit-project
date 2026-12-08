'use client';

import { AMBIENT_BG_IMAGE, HERO_BANNER_IMAGE, handleImageError } from '@/lib/images';

interface AmbientBackgroundProps {
  variant?: 'main' | 'auth';
}

export default function AmbientBackground({ variant = 'main' }: AmbientBackgroundProps) {
  return (
    <div
      aria-hidden="true"
      className={
        variant === 'auth'
          ? 'fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none'
          : 'fixed inset-0 -z-10 overflow-hidden pointer-events-none select-none'
      }
    >
      <img
        src={AMBIENT_BG_IMAGE}
        alt=""
        onError={(e) => handleImageError(e, HERO_BANNER_IMAGE)}
        className={
          variant === 'auth'
            ? 'h-full w-full object-cover blur-2xl scale-110 opacity-45 dark:opacity-35'
            : 'h-full w-full object-cover blur-2xl scale-110 opacity-20 dark:opacity-20'
        }
      />
      <div
        className={
          variant === 'auth'
            ? 'absolute inset-0 bg-white/80 dark:bg-slate-950/75'
            : 'absolute inset-0 bg-white/85 dark:bg-slate-950/80'
        }
      />
    </div>
  );
}
