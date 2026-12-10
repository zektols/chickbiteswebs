import React from 'react';
import {
  getApprovedReviews,
  getCatalogData,
  getHomepageContentMap,
  getStorefrontSettings,
} from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { HomeExperience } from '@/components/home/HomeExperience';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [settings, catalog, reviews, homepageContent] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
    getApprovedReviews(),
    getHomepageContentMap(),
  ]);

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
      transparentHero
    >
      <HomeExperience
        products={catalog.products}
        reviews={reviews}
        homepageContent={homepageContent}
      />
    </StorefrontShell>
  );
}
