'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Flame, Sparkles, Star, UtensilsCrossed } from 'lucide-react';
import { ChickMascot3D } from '@/components/three/ChickMascot3D';
import { useCart } from '@/components/providers/CartProvider';
import { formatCurrencyIDR } from '@/lib/utils/format';
import type { Product, ReviewItem } from '@/lib/types/commerce';

gsap.registerPlugin(ScrollTrigger);

const FLAVOR_SHOWCASE = [
  {
    slug: 'cilin-original',
    name: 'Original',
    tag: 'Pure Classic',
    accent: '#F2B64D',
    textDark: true,
    description: 'Rasa asin gurih klasik yang renyah dan autentik.',
    notes: 'Menonjolkan kerenyahan kulit cireng asli dengan gurih sederhana yang selalu bikin nagih.',
  },
  {
    slug: 'cilin-balado',
    name: 'Balado (Bumbu Tabur)',
    tag: 'Spicy Tangy',
    accent: '#E97826',
    textDark: false,
    description: 'Bumbu tabur balado pedas manis gurih khas jajanan favorit.',
    notes: 'Taburan balado aromatik yang merata sempurna di setiap gigitan Cilin yang garing.',
  },
  {
    slug: 'cilin-keju',
    name: 'Keju (Bumbu Tabur)',
    tag: 'Creamy Savory',
    accent: '#FFD45D',
    textDark: true,
    description: 'Bumbu tabur keju gurih lembut yang disukai semua kalangan.',
    notes: 'Rasa keju creamy yang gurih dan pas menemani waktu santai atau nugas di kampus.',
  },
  {
    slug: 'cilin-bbq',
    name: 'BBQ (Bumbu Tabur)',
    tag: 'Smokey Rich',
    accent: '#4A2615',
    textDark: false,
    description: 'Bumbu tabur BBQ dengan aroma smokey gurih manis yang kaya.',
    notes: 'Sensasi barbekyu gurih berkarakter yang berpadu renyah dengan kulit cireng hangat.',
  },
  {
    slug: 'cilin-rumput-laut',
    name: 'Rumput Laut (Bumbu Tabur)',
    tag: 'Umami Crisp',
    accent: '#2F5233',
    textDark: false,
    description: 'Bumbu tabur rumput laut gurih umami yang unik dan ringan.',
    notes: 'Aroma nori/rumput laut yang wangi dan gurih seimbang di setiap potongan Cilin.',
  },
  {
    slug: 'cilin-jagung-manis',
    name: 'Jagung Manis (Bumbu Tabur)',
    tag: 'Sweet Crunch',
    accent: '#F59E0B',
    textDark: true,
    description: 'Bumbu tabur jagung manis gurih dengan aroma hangat yang nikmat.',
    notes: 'Perpaduan manis gurih jagung yang ringan, ramah di lidah, dan bikin susah berhenti ngemil.',
  },
];

export function HomeExperience({
  products,
  reviews,
  homepageContent,
}: {
  products: Product[];
  reviews: ReviewItem[];
  homepageContent: Record<
    string,
    { title: string; subtitle: string; content: Record<string, unknown>; is_visible: boolean }
  >;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useCart();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeFlavorIndex, setActiveFlavorIndex] = useState(0);

  const heroData = homepageContent.hero;
  const introData = homepageContent.intro;
  const signatureData = homepageContent.signature;
  const brandData = homepageContent.brand;

  useEffect(() => {
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, window.scrollY / max));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.hero-stagger',
        { y: 18, opacity: 0.2 },
        {
          y: 0,
          opacity: 1,
          duration: 0.7,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        }
      );

      gsap.utils.toArray<HTMLElement>('.reveal-section').forEach((el) => {
        gsap.fromTo(
          el,
          { y: 24, opacity: 0.15 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: el,
              start: 'top 88%',
              once: true,
            },
          }
        );
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const activeFlavor = FLAVOR_SHOWCASE[activeFlavorIndex];
  const matchedProduct = products.find((p) => p.slug === activeFlavor.slug);

  return (
    <div ref={containerRef} className="overflow-x-hidden">
      {/* HERO SECTION */}
      <section className="relative min-h-[88vh] flex items-center bg-[#FFF8EB] editorial-surface border-b border-[#4A2615]/10">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7 space-y-6">
            <div className="hero-stagger inline-flex items-center gap-2 rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#4A2615]">
              <Sparkles className="h-3.5 w-3.5 text-[#E97826]" />
              SILIN, RENYAH, BIKIN NAGIH!
            </div>

            <h1 className="hero-stagger font-display text-5xl font-extrabold leading-[0.98] tracking-tight text-[#4A2615] sm:text-6xl lg:text-7xl">
              {heroData?.title ? (
                heroData.title
              ) : (
                <>
                  GOOD MOOD.
                  <br />
                  <span className="text-[#E97826]">GREAT CRUNCH.</span>
                </>
              )}
            </h1>

            <p className="hero-stagger text-lg font-semibold text-[#4A2615]/85 sm:text-xl">
              {heroData?.subtitle || 'Your New Favorite Snack Starts Here.'}
            </p>

            <p className="hero-stagger max-w-xl text-base leading-relaxed text-[#24201D]/80">
              {String(
                heroData?.content?.description ??
                  'Kenalan sama ChickBites, camilan Cilin yang renyah, gurih, dan punya berbagai pilihan rasa. Dibuat dengan semangat kreativitas mahasiswa Telkom University.'
              )}
            </p>

            <div className="hero-stagger flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2.5 rounded-full bg-[#4A2615] px-7 py-4 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] shadow-lg shadow-[#4A2615]/15 transition hover:bg-[#E97826]"
              >
                {String(heroData?.content?.primary_cta ?? 'EXPLORE OUR MENU')}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/about"
                className="inline-flex items-center gap-2.5 rounded-full border border-[#4A2615]/25 bg-[#FFFFFF] px-7 py-4 text-xs font-bold uppercase tracking-widest text-[#4A2615] transition hover:border-[#4A2615] hover:bg-[#FFD45D]/30"
              >
                {String(heroData?.content?.secondary_cta ?? 'DISCOVER CHICKBITES')}
              </Link>
            </div>
          </div>

          {/* Interactive 3D Chicken Mascot */}
          <div className="lg:col-span-5">
            <div className="relative mx-auto h-[380px] w-full max-w-[460px] rounded-[2.25rem] border border-[#4A2615]/12 bg-gradient-to-b from-[#FFD45D]/30 via-[#FFF8EB] to-[#F2B64D]/25 shadow-xl shadow-[#4A2615]/5 sm:h-[440px]">
              <ChickMascot3D scrollProgress={scrollProgress} />
            </div>
          </div>
        </div>
      </section>

      {/* A. INTRODUCING CHICKBITES */}
      {introData?.is_visible !== false && (
        <section className="reveal-section border-b border-[#4A2615]/10 bg-[#FFFFFF] py-20 sm:py-28">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-5">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
                01 / Student-Owned Food Brand
              </p>
              <h2 className="mt-4 font-display text-4xl font-bold leading-tight text-[#4A2615] sm:text-5xl">
                {introData?.title || 'NOT JUST AN ORDINARY SNACK.'}
              </h2>
            </div>
            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <p className="text-lg leading-relaxed text-[#24201D]/85">
                {String(
                  introData?.content?.description ??
                    'Lahir dari kreativitas mahasiswa Telkom University di Bandung, ChickBites mengangkat jajanan favorit kampus—Cilin (Cireng Kulit)—menjadi pengalaman camilan yang lebih rapi, konsisten, dan berkarakter.'
                )}
              </p>
              <div className="grid grid-cols-2 gap-6 border-t border-[#4A2615]/10 pt-6 sm:grid-cols-3">
                <div>
                  <p className="font-display text-2xl font-bold text-[#4A2615]">6 Rasa</p>
                  <p className="mt-1 text-xs text-[#24201D]/65">Original & 5 Bumbu Tabur</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#E97826]">Cilin</p>
                  <p className="mt-1 text-xs text-[#24201D]/65">Cireng Kulit Renyah</p>
                </div>
                <div>
                  <p className="font-display text-2xl font-bold text-[#4A2615]">Tel-U</p>
                  <p className="mt-1 text-xs text-[#24201D]/65">Bandung, Indonesia</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* B. SIGNATURE PRODUCT */}
      {signatureData?.is_visible !== false && (
        <section className="reveal-section border-b border-[#4A2615]/10 bg-[#4A2615] py-20 text-[#FFF8EB] sm:py-28">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="lg:col-span-6 space-y-6">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFD45D]">
                02 / Signature Product
              </p>
              <h2 className="font-display text-4xl font-extrabold leading-tight sm:text-6xl">
                {signatureData?.title || 'MEET THE CRUNCH.'}
              </h2>
              <p className="text-base leading-relaxed text-[#FFF8EB]/85 sm:text-lg">
                {String(
                  signatureData?.content?.description ??
                    'Cilin (Cireng Kulit) adalah signature snack ChickBites dengan lapisan luar super renyah, bagian dalam kenyal gurih, dan taburan bumbu yang menempel sempurna.'
                )}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <div className="rounded-2xl border border-[#FFF8EB]/15 bg-[#FFF8EB]/5 p-5">
                  <UtensilsCrossed className="h-5 w-5 text-[#FFD45D]" />
                  <h3 className="mt-3 font-semibold text-[#FFFFFF]">Crispy Texture</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#FFF8EB]/75">
                    Digoreng pada suhu terjaga agar renyah tahan lama tanpa terasa berminyak.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#FFF8EB]/15 bg-[#FFF8EB]/5 p-5">
                  <Flame className="h-5 w-5 text-[#E97826]" />
                  <h3 className="mt-3 font-semibold text-[#FFFFFF]">Signature Seasoning</h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#FFF8EB]/75">
                    Dari gurih Original hingga bumbu tabur Balado, Keju, BBQ, Rumput Laut, dan Jagung Manis.
                  </p>
                </div>
              </div>
              <div className="pt-2">
                <Link
                  href="/menu"
                  className="inline-flex items-center gap-2 rounded-full bg-[#FFD45D] px-7 py-3.5 text-xs font-bold uppercase tracking-widest text-[#4A2615] transition hover:bg-[#FFFFFF]"
                >
                  Lihat Semua Menu
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="grid grid-cols-2 gap-4">
                {products.slice(0, 4).map((p) => {
                  const featuredImg =
                    p.media?.find((m) => m.is_featured)?.media_url ||
                    p.media?.[0]?.media_url;
                  return (
                    <Link
                      key={p.id}
                      href={`/menu/${p.slug}`}
                      className="group overflow-hidden rounded-3xl border border-[#FFF8EB]/15 bg-[#FFF8EB]/5 p-4 transition hover:bg-[#FFF8EB]/10"
                    >
                      <div className="aspect-square overflow-hidden rounded-2xl bg-[#24201D]/40 flex items-center justify-center">
                        {featuredImg ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={featuredImg}
                            alt={p.name}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        ) : (
                          <span className="font-display text-lg font-bold text-[#FFD45D]/70">
                            {p.name}
                          </span>
                        )}
                      </div>
                      <p className="mt-3 font-semibold text-sm text-[#FFFFFF] group-hover:text-[#FFD45D]">
                        {p.name}
                      </p>
                      <p className="mt-0.5 text-xs text-[#F2B64D]">
                        {formatCurrencyIDR(p.discount_price || p.price)}
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* C. FLAVOR EXPERIENCE (6 SEASONING OPTIONS) */}
      <section className="reveal-section border-b border-[#4A2615]/10 bg-[#FFF8EB] py-20 sm:py-28">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
                03 / Flavor Experience
              </p>
              <h2 className="mt-3 font-display text-4xl font-bold text-[#4A2615] sm:text-5xl">
                Six Moods of Crunch.
              </h2>
            </div>
            <Link
              href="/find-your-match"
              className="inline-flex items-center gap-2 text-sm font-bold text-[#4A2615] underline decoration-[#E97826] underline-offset-4 hover:text-[#E97826]"
            >
              Bingung pilih rasa? Ikuti Find Your Match
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-12 grid gap-8 lg:grid-cols-12">
            <div className="lg:col-span-5 space-y-3">
              {FLAVOR_SHOWCASE.map((flavor, idx) => {
                const active = idx === activeFlavorIndex;
                return (
                  <button
                    key={flavor.slug}
                    type="button"
                    onClick={() => setActiveFlavorIndex(idx)}
                    className={`w-full rounded-2xl border p-5 text-left transition ${
                      active
                        ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB] shadow-lg shadow-[#4A2615]/10'
                        : 'border-[#4A2615]/12 bg-[#FFFFFF] text-[#4A2615] hover:border-[#E97826]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-display text-xl font-bold">{flavor.name}</span>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-wider ${
                          active
                            ? 'bg-[#FFD45D] text-[#4A2615]'
                            : 'bg-[#FFF8EB] text-[#E97826]'
                        }`}
                      >
                        {flavor.tag}
                      </span>
                    </div>
                    <p
                      className={`mt-2 text-sm ${
                        active ? 'text-[#FFF8EB]/80' : 'text-[#24201D]/70'
                      }`}
                    >
                      {flavor.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeFlavor.slug}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  style={{ backgroundColor: activeFlavor.accent }}
                  className={`flex h-full min-h-[340px] flex-col justify-between rounded-[2rem] p-8 sm:p-12 ${
                    activeFlavor.textDark ? 'text-[#4A2615]' : 'text-[#FFF8EB]'
                  }`}
                >
                  <div>
                    <span className="text-xs font-bold uppercase tracking-[0.22em] opacity-75">
                      Seasoning Spotlight
                    </span>
                    <h3 className="mt-3 font-display text-4xl font-extrabold sm:text-5xl">
                      {activeFlavor.name}
                    </h3>
                    <p className="mt-4 max-w-xl text-base leading-relaxed opacity-90 sm:text-lg">
                      {activeFlavor.notes}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-current/15 pt-6">
                    <div>
                      <p className="text-xs uppercase tracking-wider opacity-70">Harga</p>
                      <p className="font-display text-2xl font-bold">
                        {formatCurrencyIDR(
                          matchedProduct?.discount_price || matchedProduct?.price || 0
                        )}
                      </p>
                    </div>
                    <Link
                      href={`/menu/${activeFlavor.slug}`}
                      className={`inline-flex items-center gap-2 rounded-full px-6 py-3 text-xs font-bold uppercase tracking-widest transition ${
                        activeFlavor.textDark
                          ? 'bg-[#4A2615] text-[#FFF8EB] hover:bg-[#24201D]'
                          : 'bg-[#FFD45D] text-[#4A2615] hover:bg-[#FFFFFF]'
                      }`}
                    >
                      Pesan {activeFlavor.name}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </section>

      {/* D. BRAND EXPERIENCE */}
      {brandData?.is_visible !== false && (
        <section className="reveal-section border-b border-[#4A2615]/10 bg-[#FFFFFF] py-20 sm:py-28">
          <div className="mx-auto max-w-5xl px-4 text-center sm:px-6 lg:px-8">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
              04 / Brand Experience
            </p>
            <h2 className="mt-4 font-display text-4xl font-extrabold leading-tight text-[#4A2615] sm:text-6xl">
              {brandData?.title || 'MADE WITH CREATIVITY. SERVED WITH LOVE.'}
            </h2>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-[#24201D]/80 sm:text-lg">
              {String(
                brandData?.content?.description ??
                  'Dari dapur kecil mahasiswa Telkom University hingga menjadi teman setia saat nugas, nongkrong, dan istirahat—setiap pack ChickBites dibuat dengan standar kebersihan dan rasa yang konsisten.'
              )}
            </p>
            <div className="mt-8">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/25 px-7 py-3.5 text-xs font-bold uppercase tracking-widest text-[#4A2615] transition hover:bg-[#4A2615] hover:text-[#FFF8EB]"
              >
                Baca Kisah ChickBites
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* E. SOCIAL PROOF (APPROVED REVIEWS ONLY — NO FAKE TESTIMONIALS) */}
      <section className="reveal-section border-b border-[#4A2615]/10 bg-[#FFF8EB] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
                05 / Community Voices
              </p>
              <h2 className="mt-3 font-display text-3xl font-bold text-[#4A2615] sm:text-4xl">
                Apa Kata Penikmat ChickBites
              </h2>
            </div>
            <Link
              href="/menu"
              className="text-sm font-semibold text-[#4A2615] underline decoration-[#E97826] underline-offset-4 hover:text-[#E97826]"
            >
              Tulis ulasan di halaman produk →
            </Link>
          </div>

          {reviews.length === 0 ? (
            <div className="mt-10 rounded-3xl border border-dashed border-[#4A2615]/20 bg-[#FFFFFF]/70 p-10 text-center">
              <p className="font-display text-xl font-bold text-[#4A2615]">
                Belum Ada Ulasan Terpublikasi
              </p>
              <p className="mx-auto mt-2 max-w-md text-sm text-[#24201D]/70">
                ChickBites hanya menampilkan ulasan asli pelanggan yang telah diverifikasi dan
                disetujui oleh tim kami. Jadilah yang pertama memberikan ulasan setelah mencoba Cilin!
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-6 md:grid-cols-3">
              {reviews.map((rev) => (
                <article
                  key={rev.id}
                  className="flex flex-col justify-between rounded-3xl border border-[#4A2615]/10 bg-[#FFFFFF] p-6 shadow-xs"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[#E97826]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="h-4 w-4 fill-current" />
                      ))}
                    </div>
                    <p className="mt-4 text-sm leading-relaxed text-[#24201D]/85">
                      &ldquo;{rev.comment}&rdquo;
                    </p>
                  </div>
                  <p className="mt-5 text-xs font-bold uppercase tracking-wider text-[#4A2615]">
                    — {rev.customer_name}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* F. FINAL CTA */}
      <section className="reveal-section bg-[#E97826] py-20 text-[#FFFFFF] sm:py-24">
        <div className="mx-auto flex max-w-5xl flex-col items-center px-4 text-center sm:px-6 lg:px-8">
          <h2 className="font-display text-4xl font-extrabold tracking-tight sm:text-6xl">
            YOUR NEXT CRAVING STARTS HERE.
          </h2>
          <p className="mt-4 max-w-xl text-base text-[#FFF8EB]/90">
            Pesan Cilin favoritmu sekarang dan bayar mudah via QRIS dengan pelacakan pesanan
            real-time.
          </p>
          <Link
            href="/menu"
            className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-[#4A2615] px-8 py-4 text-xs font-bold uppercase tracking-widest text-[#FFD45D] shadow-xl transition hover:bg-[#24201D]"
          >
            ORDER YOUR CHICKBITES
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
