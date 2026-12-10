import { createServerSupabaseClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_ANNOUNCEMENT,
  DEFAULT_CATEGORIES,
  DEFAULT_CONTACT_INFO,
  DEFAULT_QRIS_SETTINGS,
  PLACEHOLDER_PRODUCTS,
} from './defaults';
import type {
  AboutContent,
  AnnouncementSettings,
  ContactInfo,
  Product,
  ProductCategory,
  QrisSettings,
  ReviewItem,
} from '@/lib/types/commerce';

export async function getStorefrontSettings() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      announcement: DEFAULT_ANNOUNCEMENT,
      contact: DEFAULT_CONTACT_INFO,
      about: DEFAULT_ABOUT_CONTENT,
      qris: DEFAULT_QRIS_SETTINGS,
    };
  }

  const { data } = await supabase
    .from('website_settings')
    .select('setting_key, value');

  const map = new Map<string, Record<string, unknown>>();
  for (const row of data ?? []) {
    map.set(row.setting_key, row.value as Record<string, unknown>);
  }

  return {
    configured: true,
    announcement:
      (map.get('announcement_bar') as unknown as AnnouncementSettings) ??
      DEFAULT_ANNOUNCEMENT,
    contact:
      (map.get('contact_info') as unknown as ContactInfo) ??
      DEFAULT_CONTACT_INFO,
    about:
      (map.get('about_content') as unknown as AboutContent) ??
      DEFAULT_ABOUT_CONTENT,
    qris:
      (map.get('qris_settings') as unknown as QrisSettings) ??
      DEFAULT_QRIS_SETTINGS,
  };
}

export async function getCatalogData(): Promise<{
  configured: boolean;
  categories: ProductCategory[];
  products: Product[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      categories: DEFAULT_CATEGORIES,
      products: PLACEHOLDER_PRODUCTS,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return {
      configured: false,
      categories: DEFAULT_CATEGORIES,
      products: PLACEHOLDER_PRODUCTS,
    };
  }

  const [{ data: categories }, { data: products }] = await Promise.all([
    supabase
      .from('product_categories')
      .select('*')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    supabase
      .from('products')
      .select(
        `
        *,
        category:product_categories(*),
        variants:product_variants(*),
        media:product_media(*),
        inventory(stock_quantity, reserved_quantity, low_stock_threshold, variant_id)
      `
      )
      .eq('status', 'published')
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: true }),
  ]);

  const normalizedProducts: Product[] = (products ?? []).map((p: Record<string, unknown>) => {
    const invRows = (p.inventory as Array<{
      stock_quantity: number;
      reserved_quantity: number;
      low_stock_threshold: number;
      variant_id: string | null;
    }>) ?? [];

    const totalStock = invRows.reduce(
      (sum, r) => sum + Math.max(0, (r.stock_quantity ?? 0) - (r.reserved_quantity ?? 0)),
      0
    );

    const variants = ((p.variants as Array<Record<string, unknown>>) ?? [])
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0))
      .map((v) => {
        const inv = invRows.find((r) => r.variant_id === v.id);
        return {
          ...v,
          stock_quantity: inv
            ? Math.max(0, inv.stock_quantity - inv.reserved_quantity)
            : totalStock,
        };
      });

    const media = ((p.media as Array<Record<string, unknown>>) ?? []).sort(
      (a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0)
    );

    return {
      ...(p as unknown as Product),
      variants: variants as unknown as Product['variants'],
      media: media as unknown as Product['media'],
      stock_quantity: invRows.length > 0 ? totalStock : 0,
      low_stock_threshold: invRows[0]?.low_stock_threshold ?? 10,
    };
  });

  return {
    configured: true,
    categories: (categories ?? []) as ProductCategory[],
    products: normalizedProducts,
  };
}

export async function getProductBySlug(slug: string): Promise<{
  product: Product | null;
  recommendations: Product[];
}> {
  const { products } = await getCatalogData();
  const product = products.find((p) => p.slug === slug) ?? null;
  const recommendations = products.filter((p) => p.slug !== slug).slice(0, 3);
  return { product, recommendations };
}

export async function getApprovedReviews(): Promise<ReviewItem[]> {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];

  const { data } = await supabase
    .from('reviews')
    .select('id, product_id, customer_name, rating, comment, status, is_featured, created_at')
    .eq('status', 'approved')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(12);

  return (data ?? []) as ReviewItem[];
}

export async function getHomepageContentMap() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return {};

  const { data } = await supabase
    .from('homepage_content')
    .select('*')
    .order('sort_order', { ascending: true });

  const map: Record<
    string,
    { title: string; subtitle: string; content: Record<string, unknown>; is_visible: boolean }
  > = {};
  for (const row of data ?? []) {
    map[row.section_key] = {
      title: row.title ?? '',
      subtitle: row.subtitle ?? '',
      content: (row.content as Record<string, unknown>) ?? {},
      is_visible: Boolean(row.is_visible),
    };
  }
  return map;
}

export async function getActivePromotions() {
  const supabase = await createServerSupabaseClient();
  if (!supabase) return [];
  const now = new Date().toISOString();

  const { data } = await supabase
    .from('promotions')
    .select('*')
    .eq('is_active', true)
    .or(`starts_at.is.null,starts_at.lte.${now}`)
    .or(`ends_at.is.null,ends_at.gte.${now}`)
    .order('created_at', { ascending: false });

  return data ?? [];
}
