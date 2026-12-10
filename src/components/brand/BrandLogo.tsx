'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  darkBackground?: boolean;
  asLink?: boolean;
}

/**
 * Strictly preserves the official ChickBites logo file at /images/chickbites-logo.png.
 * Never redraws, alters proportions, or substitutes an AI-generated mascot logo.
 */
export function BrandLogo({
  className = '',
  size = 'md',
  showTagline = false,
  darkBackground = false,
  asLink = true,
}: BrandLogoProps) {
  const imgRef = useRef<HTMLImageElement>(null);
  const [imgReady, setImgReady] = useState(false);
  const [imgMissing, setImgMissing] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      const el = imgRef.current;
      if (el && el.complete) {
        if (el.naturalWidth > 0) {
          setImgReady(true);
        } else {
          setImgMissing(true);
        }
      }
    });
  }, []);

  const imgDimensions =
    size === 'sm' ? 'h-9 w-auto' : size === 'lg' ? 'h-16 w-auto' : 'h-11 w-auto';

  const content = (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      {!imgMissing && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src="/images/chickbites-logo.png"
          alt="CHICKBITES Official Logo"
          onLoad={() => setImgReady(true)}
          onError={() => setImgMissing(true)}
          className={`${imgDimensions} object-contain select-none ${
            imgReady ? 'block' : 'hidden'
          }`}
        />
      )}
      {(!imgReady || imgMissing) && (
        <span className="inline-flex flex-col leading-none">
          <span
            className={`font-display font-extrabold tracking-tight ${
              size === 'lg' ? 'text-2xl sm:text-3xl' : size === 'sm' ? 'text-lg' : 'text-xl'
            } ${darkBackground ? 'text-[#FFD45D]' : 'text-[#4A2615]'}`}
          >
            CHICK<span className="text-[#E97826]">BITES</span>
          </span>
          {showTagline && (
            <span
              className={`mt-1 text-[10px] font-bold tracking-[0.22em] uppercase ${
                darkBackground ? 'text-[#FFF8EB]/80' : 'text-[#4A2615]/70'
              }`}
            >
              SILIN, RENYAH, BIKIN NAGIH!
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!asLink) return content;

  return (
    <Link
      href="/"
      className="inline-flex items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E97826] rounded-lg"
    >
      {content}
    </Link>
  );
}
