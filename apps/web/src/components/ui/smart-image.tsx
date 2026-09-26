'use client';

import Image, { type ImageProps, type StaticImageData } from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { canOptimizeImage } from '@/lib/image-hosts';

type Props = Omit<ImageProps, 'src' | 'placeholder'> & {
  src: string | StaticImageData;
  /** Shown instead if the image fails to load (e.g. a deleted upload). */
  fallback?: StaticImageData;
};

/**
 * next/image for content that may come from anywhere (admin uploads, blog URLs):
 * optimizes allow-listed hosts, serves other hosts as-is instead of throwing,
 * and swaps in a fallback photo when the source is broken.
 */
export default function SmartImage({ src, fallback, alt, ...rest }: Props) {
  const [failed, setFailed] = useState(false);
  const ref = useRef<HTMLImageElement>(null);

  // An image that failed before hydration never fires React's onError.
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setFailed(true);
  }, [src]);

  const current = failed && fallback ? fallback : src;
  const isStatic = typeof current !== 'string';

  return (
    <Image
      ref={ref}
      src={current}
      alt={alt}
      unoptimized={!isStatic && !canOptimizeImage(current)}
      placeholder={isStatic ? 'blur' : 'empty'}
      onError={() => setFailed(true)}
      {...rest}
    />
  );
}
