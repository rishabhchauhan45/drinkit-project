'use client';

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  fallbackSrc?: string;
  sizes?: string;
  priority?: boolean;
}

const DEFAULT_FALLBACK = 'https://placehold.co/400x400/18181b/ffffff.png?text=DrinkIt';

function ImageWithFallback({
  src,
  alt,
  width,
  height,
  fill,
  className,
  fallbackSrc = DEFAULT_FALLBACK,
  sizes,
  priority = false,
}: ImageWithFallbackProps) {
  const [imgSrc, setImgSrc] = React.useState(src || fallbackSrc);
  const [isLoading, setIsLoading] = React.useState(true);
  const [hasError, setHasError] = React.useState(false);

  React.useEffect(() => {
    setImgSrc(src || fallbackSrc);
    setIsLoading(true);
    setHasError(false);
  }, [src, fallbackSrc]);

  return (
    <div className={cn('relative overflow-hidden', fill && 'h-full w-full', className)}>
      {isLoading && (
        <div className="absolute inset-0 animate-pulse bg-muted rounded-lg" />
      )}
      {hasError ? (
        <img
          src={fallbackSrc}
          alt={alt}
          className={cn('w-full h-full object-contain', className)}
        />
      ) : (
        <Image
          src={imgSrc}
          alt={alt}
          width={fill ? undefined : (width || 300)}
          height={fill ? undefined : (height || 300)}
          fill={fill}
          sizes={sizes || '(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw'}
          priority={priority}
          unoptimized={typeof imgSrc === 'string' && (imgSrc.startsWith('http://localhost') || imgSrc.startsWith('http://127.0.0.1'))}
          className={cn(
            'object-contain transition-opacity duration-300',
            isLoading ? 'opacity-0' : 'opacity-100'
          )}
          onLoad={() => setIsLoading(false)}
          onError={() => {
            setHasError(true);
            setImgSrc(fallbackSrc);
            setIsLoading(false);
          }}
        />
      )}
    </div>
  );
}

export { ImageWithFallback };
export default ImageWithFallback;
