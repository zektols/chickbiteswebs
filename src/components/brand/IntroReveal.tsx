'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BrandLogo } from './BrandLogo';

const SESSION_KEY = 'chickbites_intro_seen';

/**
 * Short intro logo reveal, shown once per browser session on the storefront.
 * Uses the official logo (BrandLogo) untouched. Skipped for reduced motion,
 * and can be dismissed with a click or any key.
 */
export function IntroReveal() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let seen = true;
    try {
      seen = sessionStorage.getItem(SESSION_KEY) === '1';
      sessionStorage.setItem(SESSION_KEY, '1');
    } catch {
      /* storage blocked: skip intro */
    }
    const reduced =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      localStorage.getItem('chickbites_reduced_motion') === 'true';
    if (seen || reduced) return;

    queueMicrotask(() => setShow(true));
    const done = window.setTimeout(() => setShow(false), 1700);
    const skip = () => setShow(false);
    window.addEventListener('keydown', skip, { once: true });
    return () => {
      window.clearTimeout(done);
      window.removeEventListener('keydown', skip);
    };
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="intro"
          role="presentation"
          onClick={() => setShow(false)}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#FFF8EB]"
          initial={{ opacity: 1 }}
          exit={{ clipPath: 'inset(0 0 100% 0)' }}
          transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          >
            <BrandLogo size="lg" asLink={false} />
          </motion.div>
          <div className="mt-6 overflow-hidden">
            <motion.p
              className="font-display text-xs font-bold uppercase tracking-[0.35em] text-[#4A2615]"
              initial={{ y: '110%' }}
              animate={{ y: 0 }}
              transition={{ delay: 0.35, duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              Silin, renyah, bikin nagih!
            </motion.p>
          </div>
          <motion.div
            className="mt-8 h-[2px] w-40 origin-left bg-[#E97826]"
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ delay: 0.2, duration: 1.2, ease: 'easeInOut' }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
