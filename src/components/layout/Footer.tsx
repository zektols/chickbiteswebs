import React from 'react';
import Link from 'next/link';
import { AtSign, Mail, MapPin, MessageCircle } from 'lucide-react';
import { BrandLogo } from '@/components/brand/BrandLogo';
import type { ContactInfo } from '@/lib/types/commerce';

export function Footer({ contact }: { contact: ContactInfo }) {
  return (
    <footer className="border-t border-[#4A2615]/15 bg-[#4A2615] text-[#FFF8EB]">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-12 md:grid-cols-12">
          <div className="md:col-span-5 space-y-5">
            <BrandLogo size="lg" darkBackground showTagline asLink={false} />
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#FFD45D]">
              SILIN, RENYAH, BIKIN NAGIH!
            </p>
            <p className="max-w-md text-sm leading-relaxed text-[#FFF8EB]/80">
              Student-owned food brand dari Telkom University, Bandung. Menghadirkan Cilin
              (Cireng Kulit) super renyah dengan racikan bumbu pilihan.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#F2B64D]">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm text-[#FFF8EB]/85">
              <li>
                <Link href="/" className="hover:text-[#FFD45D] transition">
                  Home
                </Link>
              </li>
              <li>
                <Link href="/menu" className="hover:text-[#FFD45D] transition">
                  Our Menu
                </Link>
              </li>
              <li>
                <Link href="/find-your-match" className="hover:text-[#FFD45D] transition">
                  Find Your Match
                </Link>
              </li>
              <li>
                <Link href="/about" className="hover:text-[#FFD45D] transition">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/account" className="hover:text-[#FFD45D] transition">
                  Customer Account & Tracking
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#F2B64D]">
              Contact & Location
            </h3>
            <ul className="space-y-3 text-sm text-[#FFF8EB]/85">
              <li>
                <a
                  href={contact.whatsapp_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#FFD45D] transition"
                >
                  <MessageCircle className="h-4 w-4 text-[#FFD45D]" />
                  WhatsApp: {contact.whatsapp}
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex items-center gap-2.5 hover:text-[#FFD45D] transition"
                >
                  <Mail className="h-4 w-4 text-[#FFD45D]" />
                  {contact.email}
                </a>
              </li>
              <li>
                <a
                  href={contact.instagram_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2.5 hover:text-[#FFD45D] transition"
                >
                  <AtSign className="h-4 w-4 text-[#FFD45D]" />
                  {contact.instagram}
                </a>
              </li>
              <li className="inline-flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#FFD45D]" />
                <span>{contact.location}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-[#FFF8EB]/15 pt-8 text-xs text-[#FFF8EB]/65 sm:flex-row">
          <p>© {new Date().getFullYear()} CHICKBITES. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <Link href="/admin" className="hover:text-[#FFD45D]">
              Admin Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
