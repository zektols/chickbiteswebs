import React from 'react';
import Link from 'next/link';
import { ArrowRight, AtSign, Mail, MapPin, MessageCircle } from 'lucide-react';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { BrandLogo } from '@/components/brand/BrandLogo';

export const dynamic = 'force-dynamic';

export default async function AboutPage() {
  const [settings, catalog] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
  ]);

  const { about, contact } = settings;

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={contact}
      products={catalog.products}
    >
      <article className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24 space-y-20">
        {/* Header */}
        <header className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-8 space-y-5">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
              OUR STORY • TELKOM UNIVERSITY
            </p>
            <h1 className="font-display text-5xl font-extrabold leading-tight text-[#4A2615] sm:text-6xl">
              {about.headline || 'MORE THAN JUST A SNACK.'}
            </h1>
            <p className="text-lg leading-relaxed text-[#24201D]/80">
              {about.story}
            </p>
          </div>
          <div className="lg:col-span-4 flex flex-col items-center justify-center rounded-[2rem] border border-[#4A2615]/12 bg-[#FFFFFF] p-8 text-center">
            <BrandLogo size="lg" showTagline asLink={false} />
            <p className="mt-4 text-xs font-bold uppercase tracking-[0.2em] text-[#E97826]">
              SILIN, RENYAH, BIKIN NAGIH!
            </p>
          </div>
        </header>

        {/* Mission */}
        <section className="rounded-[2.25rem] bg-[#4A2615] p-8 text-[#FFF8EB] sm:p-12">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFD45D]">
            OUR MISSION
          </p>
          <div className="mt-6 grid gap-6 md:grid-cols-3">
            {(about.mission ?? []).map((item, idx) => (
              <div
                key={idx}
                className="rounded-2xl border border-[#FFF8EB]/15 bg-[#FFF8EB]/5 p-6"
              >
                <span className="font-mono-code text-xs font-bold text-[#FFD45D]">
                  0{idx + 1}
                </span>
                <p className="mt-3 font-display text-xl font-bold leading-snug">
                  {item}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Contact */}
        <section className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
              GET IN TOUCH
            </p>
            <h2 className="font-display text-3xl font-bold text-[#4A2615] sm:text-4xl">
              Hubungi ChickBites
            </h2>
            <p className="text-sm leading-relaxed text-[#24201D]/75">
              Ada pertanyaan seputar pemesanan, kolaborasi acara kampus, atau bulk order di area Telkom University? Hubungi kami langsung.
            </p>
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-[#E97826] px-6 py-3 text-xs font-bold uppercase tracking-widest text-[#FFFFFF] hover:bg-[#4A2615]"
            >
              Pesan Sekarang
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="lg:col-span-7 grid gap-4 sm:grid-cols-2">
            <a
              href={contact.whatsapp_url}
              target="_blank"
              rel="noreferrer"
              className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 transition hover:border-[#E97826]"
            >
              <MessageCircle className="h-6 w-6 text-[#E97826]" />
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#4A2615]/60">
                WhatsApp
              </p>
              <p className="mt-1 font-display text-xl font-bold text-[#4A2615]">
                {contact.whatsapp}
              </p>
            </a>

            <a
              href={`mailto:${contact.email}`}
              className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 transition hover:border-[#E97826]"
            >
              <Mail className="h-6 w-6 text-[#E97826]" />
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#4A2615]/60">
                Email
              </p>
              <p className="mt-1 font-display text-xl font-bold text-[#4A2615] break-all">
                {contact.email}
              </p>
            </a>

            <a
              href={contact.instagram_url}
              target="_blank"
              rel="noreferrer"
              className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 transition hover:border-[#E97826]"
            >
              <AtSign className="h-6 w-6 text-[#E97826]" />
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#4A2615]/60">
                Instagram
              </p>
              <p className="mt-1 font-display text-xl font-bold text-[#4A2615]">
                {contact.instagram}
              </p>
            </a>

            <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6">
              <MapPin className="h-6 w-6 text-[#E97826]" />
              <p className="mt-4 text-xs font-bold uppercase tracking-wider text-[#4A2615]/60">
                Location
              </p>
              <p className="mt-1 font-display text-lg font-bold text-[#4A2615]">
                {contact.location}
              </p>
            </div>
          </div>
        </section>
      </article>
    </StorefrontShell>
  );
}
