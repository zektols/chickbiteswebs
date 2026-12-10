import React from 'react';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { MenuCatalog } from '@/components/menu/MenuCatalog';

export const dynamic = 'force-dynamic';

export default async function MenuPage() {
  const [settings, catalog] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
  ]);

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <MenuCatalog
        categories={catalog.categories}
        products={catalog.products}
        configured={catalog.configured}
      />
    </StorefrontShell>
  );
}
