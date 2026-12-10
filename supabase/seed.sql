-- =============================================================================
-- CHICKBITES INITIAL SEED DATA (Catalog Structure, CMS Defaults, Settings)
-- NOTE: Prices start at 0 (editable placeholders) until configured by Admin.
-- NOTE: Official QRIS image must be uploaded by Admin in /admin/settings.
-- NOTE: No fake testimonials, fake orders, or fake revenue are seeded.
-- =============================================================================

-- 1. Product Categories
INSERT INTO public.product_categories (name, slug, description, sort_order, is_active)
VALUES
  ('Cilin', 'cilin', 'Cireng Kulit renyah khas ChickBites dengan bumbu tabur pilihan.', 1, TRUE),
  ('Drinks', 'drinks', 'Minuman segar pendamping camilan ChickBites.', 2, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- 2. Initial Products (Prices set to 0 placeholder until admin configures actual prices)
INSERT INTO public.products (category_id, name, slug, short_description, description, price, sku, status, is_available, is_featured, seo_title, seo_description)
SELECT
  c.id,
  p.name,
  p.slug,
  p.short_description,
  p.description,
  0,
  p.sku,
  'published',
  TRUE,
  p.is_featured,
  p.name || ' — ChickBites',
  p.short_description
FROM (
  VALUES
    ('cilin', 'Cilin Original', 'cilin-original', 'Rasa asin gurih klasik yang renyah dan autentik.', 'Cilin (Cireng Kulit) original goreng renyah dengan rasa gurih autentik yang sederhana dan selalu bikin nagih.', 'CB-CIL-OR', TRUE),
    ('cilin', 'Cilin Balado', 'cilin-balado', 'Bumbu tabur balado pedas manis gurih yang bikin nagih.', 'Cilin (Cireng Kulit) renyah berpadu bumbu tabur balado pedas gurih dengan aroma khas yang menggugah selera.', 'CB-CIL-BL', TRUE),
    ('cilin', 'Cilin Keju', 'cilin-keju', 'Bumbu tabur keju dengan cita rasa gurih lembut.', 'Cilin (Cireng Kulit) goreng renyah dengan bumbu tabur keju gurih yang pas untuk menemani waktu santai dan nugas.', 'CB-CIL-KJ', TRUE),
    ('cilin', 'Cilin BBQ', 'cilin-bbq', 'Bumbu tabur BBQ dengan aroma smokey gurih yang kaya.', 'Cilin (Cireng Kulit) renyah dibalut bumbu tabur BBQ smokey gurih manis yang berkarakter.', 'CB-CIL-BBQ', TRUE),
    ('cilin', 'Cilin Rumput Laut', 'cilin-rumput-laut', 'Bumbu tabur rumput laut gurih umami yang unik.', 'Cilin (Cireng Kulit) dengan taburan bumbu rumput laut wangi dan gurih umami yang bikin susah berhenti ngemil.', 'CB-CIL-RL', TRUE),
    ('cilin', 'Cilin Jagung Manis', 'cilin-jagung-manis', 'Bumbu tabur jagung manis dengan paduan manis gurih nikmat.', 'Cilin (Cireng Kulit) renyah berpadu bumbu tabur jagung manis yang wangi, manis gurih, dan disukai semua usia.', 'CB-CIL-JM', TRUE),
    ('drinks', 'Es Teh', 'es-teh', 'Minuman teh dingin yang menyegarkan.', 'Es Teh segar racikan pas untuk menetralkan gurih dan pedasnya Cilin ChickBites.', 'CB-DRK-ET', TRUE)
) AS p(cat_slug, name, slug, short_description, description, sku, is_featured)
JOIN public.product_categories c ON c.slug = p.cat_slug
ON CONFLICT (slug) DO NOTHING;

-- 3. Default Variants & Inventory Rows
INSERT INTO public.product_variants (product_id, name, variant_type, price_adjustment, sku, is_available, sort_order)
SELECT id, 'Regular Pack', 'Ukuran', 0, sku || '-REG', TRUE, 1
FROM public.products
ON CONFLICT DO NOTHING;

INSERT INTO public.inventory (product_id, variant_id, stock_quantity, reserved_quantity, low_stock_threshold)
SELECT p.id, v.id, 50, 0, 10
FROM public.products p
JOIN public.product_variants v ON v.product_id = p.id
ON CONFLICT DO NOTHING;

-- 4. Website Settings (QRIS starts inactive/unconfigured until admin uploads QRIS asset)
INSERT INTO public.website_settings (setting_key, value)
VALUES
  ('announcement_bar', '{"enabled": true, "message": "SILIN, RENYAH, BIKIN NAGIH! Pesan Cilin favoritmu dari Telkom University.", "cta_text": "Lihat Menu", "cta_url": "/menu"}'::jsonb),
  ('qris_settings', '{"is_active": false, "merchant_name": "CHICKBITES", "qris_image_url": "", "instructions": "1. Scan kode QRIS melalui aplikasi e-wallet atau mobile banking.\\n2. Pastikan nominal transfer sesuai dengan total pesanan.\\n3. Unggah bukti pembayaran pada halaman ini untuk verifikasi admin.", "expiration_minutes": 1440}'::jsonb),
  ('contact_info', '{"whatsapp": "081219668420", "whatsapp_url": "https://wa.me/6281219668420", "email": "chickbites@gmail.com", "instagram": "@chi.ckbites", "instagram_url": "https://www.instagram.com/chi.ckbites/", "location": "Telkom University, Bandung, Indonesia."}'::jsonb),
  ('about_content', '{"headline": "MORE THAN JUST A SNACK.", "story": "ChickBites lahir dari semangat kewirausahaan mahasiswa Telkom University yang ingin menghadirkan camilan lokal Cilin (Cireng Kulit) dengan standar rasa, kerenyahan, dan pengalaman digital yang modern.", "mission": ["Deliver delicious and quality snacks.", "Create exciting flavor experiences.", "Develop a recognizable student-owned food brand."]}'::jsonb),
  ('cancellation_rules', '{"allow_customer_cancel_statuses": ["awaiting_payment", "payment_rejected"]}'::jsonb)
ON CONFLICT (setting_key) DO NOTHING;

-- 5. Homepage Content Sections
INSERT INTO public.homepage_content (section_key, title, subtitle, content, is_visible, sort_order)
VALUES
  ('hero', 'GOOD MOOD. GREAT CRUNCH.', 'Your New Favorite Snack Starts Here.', '{"description": "Kenalan sama ChickBites, camilan Cilin yang renyah, gurih, dan punya berbagai pilihan rasa. Dibuat dengan semangat kreativitas mahasiswa Telkom University.", "primary_cta": "EXPLORE OUR MENU", "secondary_cta": "DISCOVER CHICKBITES"}'::jsonb, TRUE, 1),
  ('intro', 'NOT JUST AN ORDINARY SNACK.', 'Student-Owned Food Brand from Telkom University', '{"description": "Kami memadukan resep Cireng Kulit tradisional yang garing dengan bumbu tabur modern dan kurasi visual yang berkarakter."}'::jsonb, TRUE, 2),
  ('signature', 'MEET THE CRUNCH.', 'Cilin (Cireng Kulit)', '{"description": "Tekstur kulit luar yang super renyah, bagian dalam yang kenyal, dibalut bumbu pilihan yang merata di setiap gigitan."}'::jsonb, TRUE, 3),
  ('brand', 'MADE WITH CREATIVITY. SERVED WITH LOVE.', 'From Telkom University to Your Daily Craving', '{"description": "Setiap porsi Cilin dibuat dengan perhatian penuh pada kebersihan, kesegaran minyak, dan takaran bumbu yang konsisten."}'::jsonb, TRUE, 4)
ON CONFLICT (section_key) DO NOTHING;
