'use client';

import * as React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { SAFE_FALLBACK_IMAGE, handleImageError } from '@/lib/images';

interface ImageWithFallbackProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  className?: string;
  imageClassName?: string;
  fallbackSrc?: string;
  sizes?: string;
  priority?: boolean;
}

function ImageWithFallback({
  src,
  alt,
  width,
  height,
  fill,
  className,
  imageClassName,
  fallbackSrc = SAFE_FALLBACK_IMAGE,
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

  const objectFitClass = className?.includes('object-cover') ? 'object-cover' : 'object-contain';

  return (
    <div className={cn('relative overflow-hidden', fill && 'h-full w-full', className)}>
      {isLoading && (
        <div className="absolute inset-0 skeleton-shimmer rounded-lg" />
      )}
      {hasError ? (
        <img
          src={fallbackSrc}
          alt={alt}
          onError={(e) => handleImageError(e, SAFE_FALLBACK_IMAGE)}
          className={cn('w-full h-full', objectFitClass, imageClassName)}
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
          unoptimized
          className={cn(
            'transition-opacity duration-300',
            objectFitClass,
            imageClassName,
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
