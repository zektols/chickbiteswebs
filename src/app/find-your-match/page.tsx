import React from 'react';
import { getCatalogData, getStorefrontSettings } from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { FlavorMatchSurvey } from '@/components/survey/FlavorMatchSurvey';

export const dynamic = 'force-dynamic';

export default async function FindYourMatchPage() {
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
      <FlavorMatchSurvey />
    </StorefrontShell>
  );
}
