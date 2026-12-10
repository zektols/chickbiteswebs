'use client';

import React, { useState } from 'react';
import { AnnouncementBar } from './AnnouncementBar';
import { Navbar } from './Navbar';
import { SearchModal } from './SearchModal';
import { CartDrawer } from './CartDrawer';
import { Footer } from './Footer';
import { IntroReveal } from '@/components/brand/IntroReveal';
import type { AnnouncementSettings, ContactInfo, Product } from '@/lib/types/commerce';

export function StorefrontShell({
  children,
  announcement,
  contact,
  products,
  transparentHero = false,
}: {
  children: React.ReactNode;
  announcement: AnnouncementSettings;
  contact: ContactInfo;
  products: Product[];
  transparentHero?: boolean;
}) {
  const [searchOpen, setSearchOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-[#FFF8EB] text-[#24201D]">
      <IntroReveal />
      <AnnouncementBar announcement={announcement} />
      <Navbar onOpenSearch={() => setSearchOpen(true)} transparentHero={transparentHero} />
      <main className="flex-1">{children}</main>
      <Footer contact={contact} />
      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        products={products}
      />
      <CartDrawer />
    </div>
  );
}
