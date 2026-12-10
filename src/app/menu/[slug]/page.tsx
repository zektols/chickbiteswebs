import React from 'react';
import { notFound } from 'next/navigation';
import {
  getApprovedReviews,
  getCatalogData,
  getProductBySlug,
  getStorefrontSettings,
} from '@/lib/data/storefront';
import { StorefrontShell } from '@/components/layout/StorefrontShell';
import { ProductDetailView } from '@/components/menu/ProductDetailView';

export const dynamic = 'force-dynamic';

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [settings, catalog, detail, allReviews] = await Promise.all([
    getStorefrontSettings(),
    getCatalogData(),
    getProductBySlug(slug),
    getApprovedReviews(),
  ]);

  if (!detail.product) {
    notFound();
  }

  const productReviews = allReviews.filter(
    (r) => !r.product_id || r.product_id === detail.product?.id
  );

  return (
    <StorefrontShell
      announcement={settings.announcement}
      contact={settings.contact}
      products={catalog.products}
    >
      <ProductDetailView
        product={detail.product}
        recommendations={detail.recommendations}
        reviews={productReviews}
      />
    </StorefrontShell>
  );
}
