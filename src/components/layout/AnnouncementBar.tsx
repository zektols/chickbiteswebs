'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { X, Sparkles } from 'lucide-react';
import type { AnnouncementSettings } from '@/lib/types/commerce';

export function AnnouncementBar({
  announcement,
}: {
  announcement: AnnouncementSettings;
}) {
  const [dismissed, setDismissed] = useState(false);

  if (!announcement.enabled || !announcement.message || dismissed) {
    return null;
  }

  return (
    <div className="relative z-50 bg-[#4A2615] text-[#FFF8EB] px-4 py-2 text-xs sm:text-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-center gap-3 pr-8 text-center">
        <Sparkles className="hidden h-3.5 w-3.5 shrink-0 text-[#FFD45D] sm:inline" />
        <p className="font-medium tracking-wide">
          {announcement.message}
          {announcement.cta_text && announcement.cta_url && (
            <Link
              href={announcement.cta_url}
              className="ml-2.5 inline-flex items-center font-semibold text-[#FFD45D] underline decoration-[#FFD45D]/50 underline-offset-4 hover:text-[#FFFFFF]"
            >
              {announcement.cta_text} →
            </Link>
          )}
        </p>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Tutup pengumuman"
          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-[#FFF8EB]/70 hover:bg-[#FFF8EB]/10 hover:text-[#FFFFFF]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
