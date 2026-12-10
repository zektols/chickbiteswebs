'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Sparkles } from 'lucide-react';
import { useCart } from '@/components/providers/CartProvider';

const ChickMascotScene = dynamic(
  () => import('./ChickMascotScene').then((mod) => mod.ChickMascotScene),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center">
        <div className="h-44 w-44 animate-pulse rounded-full bg-[#FFD45D]/30 border border-[#4A2615]/10" />
      </div>
    ),
  }
);

function detectWebGLSupport(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/** Very low-end devices (data saver / ≤2GB RAM) get the static fallback. */
function isConstrainedDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  return Boolean(nav.connection?.saveData) || (nav.deviceMemory !== undefined && nav.deviceMemory <= 2);
}

const OFFICIAL_MODEL_URL = '/models/chick-mascot.glb';

export function ChickMascot3D({
  scrollProgress = 0,
}: {
  scrollProgress?: number;
}) {
  const { reducedMotion } = useCart();
  const [webglSupported, setWebglSupported] = useState(true);
  const [chirpText, setChirpText] = useState<string | null>(null);
  const [modelUrl, setModelUrl] = useState<string | null>(null);

  useEffect(() => {
    queueMicrotask(() => {
      setWebglSupported(detectWebGLSupport() && !isConstrainedDevice());
    });
    // Use the official GLB automatically once it is placed in public/models.
    fetch(OFFICIAL_MODEL_URL, { method: 'HEAD' })
      .then((res) => {
        const type = res.headers.get('content-type') || '';
        if (res.ok && !type.includes('text/html')) setModelUrl(OFFICIAL_MODEL_URL);
      })
      .catch(() => undefined);
  }, []);

  const handleInteract = () => {
    const messages = ['Renyah banget!', 'Cobain Cilin yuk!', 'Bikin nagih!'];
    setChirpText(messages[Math.floor(Math.random() * messages.length)]);
    setTimeout(() => setChirpText(null), 1800);
  };

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center rounded-3xl border border-[#4A2615]/15 bg-[#FFD45D]/25 p-8 text-center">
        <Sparkles className="h-8 w-8 text-[#E97826]" />
        <p className="mt-3 font-display text-xl font-bold text-[#4A2615]">
          CHICKBITES MASCOT
        </p>
        <p className="mt-1 text-xs text-[#24201D]/70">
          SILIN, RENYAH, BIKIN NAGIH!
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full select-none">
      {chirpText && (
        <div className="pointer-events-none absolute right-6 top-6 z-10 rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold text-[#4A2615] shadow-md">
          {chirpText}
        </div>
      )}
      <ChickMascotScene
        scrollProgress={scrollProgress}
        reducedMotion={reducedMotion}
        onInteract={handleInteract}
        modelUrl={modelUrl}
      />
      <p className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#FFFFFF]/80 px-3 py-1 text-[11px] font-medium text-[#4A2615]/75 backdrop-blur-xs border border-[#4A2615]/10">
        Arahkan kursor atau klik maskot ChickBites
      </p>
    </div>
  );
}
