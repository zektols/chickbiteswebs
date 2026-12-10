export type AdminRole = 'super_admin' | 'admin' | 'order_manager' | 'content_manager';
export type UserRole = AdminRole | 'customer';

export type OrderStatus =
  | 'awaiting_payment'
  | 'payment_under_verification'
  | 'payment_rejected'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'completed'
  | 'cancelled';

export type PaymentStatus =
  | 'awaiting_payment'
  | 'under_verification'
  | 'paid'
  | 'rejected'
  | 'refunded';

export type VerificationStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'rejected'
  | 'new_proof_requested';

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  is_active: boolean;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  variant_type: string;
  price_adjustment: number;
  sku: string | null;
  is_available: boolean;
  sort_order: number;
  stock_quantity?: number;
  low_stock_threshold?: number;
}

export interface ProductMedia {
  id: string;
  product_id: string;
  media_url: string;
  storage_path: string;
  media_type: 'image' | 'video';
  alt_text: string;
  caption: string;
  is_featured: boolean;
  sort_order: number;
}

export interface Product {
  id: string;
  category_id: string | null;
  category?: ProductCategory | null;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price: number;
  discount_price: number | null;
  sku: string | null;
  status: 'draft' | 'published' | 'archived';
  is_available: boolean;
  is_featured: boolean;
  seo_title: string;
  seo_description: string;
  variants?: ProductVariant[];
  media?: ProductMedia[];
  stock_quantity?: number;
  low_stock_threshold?: number;
  created_at?: string;
  updated_at?: string;
}

export interface CartItem {
  key: string;
  productId: string;
  variantId: string | null;
  productName: string;
  productSlug: string;
  variantName: string;
  unitPrice: number;
  quantity: number;
  imageUrl: string | null;
  maxStock: number;
}

export interface ReviewItem {
  id: string;
  product_id: string | null;
  customer_name: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'hidden';
  is_featured: boolean;
  created_at: string;
}

export interface QrisSettings {
  is_active: boolean;
  merchant_name: string;
  qris_image_url: string;
  instructions: string;
  expiration_minutes: number;
}

export interface AnnouncementSettings {
  enabled: boolean;
  message: string;
  cta_text: string;
  cta_url: string;
}

export interface ContactInfo {
  whatsapp: string;
  whatsapp_url: string;
  email: string;
  instagram: string;
  instagram_url: string;
  location: string;
}

export interface AboutContent {
  headline: string;
  story: string;
  mission: string[];
  image_url?: string;
}
