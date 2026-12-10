import type {
  AboutContent,
  AnnouncementSettings,
  ContactInfo,
  Product,
  ProductCategory,
  QrisSettings,
} from '@/lib/types/commerce';

export const DEFAULT_ANNOUNCEMENT: AnnouncementSettings = {
  enabled: true,
  message:
    'SILIN, RENYAH, BIKIN NAGIH! Camilan Cilin & Es Teh khas mahasiswa Telkom University.',
  cta_text: 'Lihat Menu',
  cta_url: '/menu',
};

export const DEFAULT_CONTACT_INFO: ContactInfo = {
  whatsapp: '081219668420',
  whatsapp_url: 'https://wa.me/6281219668420',
  email: 'chickbites@gmail.com',
  instagram: '@chi.ckbites',
  instagram_url: 'https://www.instagram.com/chi.ckbites/',
  location: 'Telkom University, Bandung, Indonesia.',
};

export const DEFAULT_ABOUT_CONTENT: AboutContent = {
  headline: 'MORE THAN JUST A SNACK.',
  story:
    'ChickBites adalah brand kuliner milik mahasiswa Telkom University yang lahir dari kecintaan pada jajanan lokal Indonesia. Lewat produk signature Cilin (Cireng Kulit), kami menghadirkan tekstur super renyah di luar, kenyal nikmat di dalam, dan pilihan bumbu tabur kekinian dalam standar kualitas yang terjaga.',
  mission: [
    'Deliver delicious and quality snacks.',
    'Create exciting flavor experiences.',
    'Develop a recognizable student-owned food brand.',
  ],
};

export const DEFAULT_QRIS_SETTINGS: QrisSettings = {
  is_active: false,
  merchant_name: 'CHICKBITES',
  qris_image_url: '',
  instructions:
    '1. Buka aplikasi e-wallet atau mobile banking yang mendukung QRIS.\n2. Scan kode QRIS resmi CHICKBITES.\n3. Pastikan nominal pembayaran sesuai persis dengan Grand Total.\n4. Unggah bukti transfer untuk verifikasi admin.',
  expiration_minutes: 1440,
};

export const DEFAULT_CATEGORIES: ProductCategory[] = [
  {
    id: 'cat-cilin',
    name: 'Cilin',
    slug: 'cilin',
    description: 'Cireng Kulit renyah khas ChickBites dengan bumbu tabur pilihan.',
    sort_order: 1,
    is_active: true,
  },
  {
    id: 'cat-drinks',
    name: 'Drinks',
    slug: 'drinks',
    description: 'Minuman teh dingin menyegarkan pendamping Cilin.',
    sort_order: 2,
    is_active: true,
  },
];

// Editable placeholder catalog used ONLY when Supabase has not been connected yet.
// Prices are intentionally 0 ("Harga Segera Hadir") until configured in Admin -> Products.
export const PLACEHOLDER_PRODUCTS: Product[] = [
  {
    id: 'prod-sweet-cheese',
    category_id: 'cat-cilin',
    category: DEFAULT_CATEGORIES[0],
    name: 'Cilin Sweet Cheese',
    slug: 'cilin-sweet-cheese',
    short_description: 'Bubuk keju dengan cita rasa gurih dan sedikit manis.',
    description:
      'Cilin (Cireng Kulit) goreng renyah berpadu bubuk keju gurih dengan sentuhan rasa manis yang seimbang. Cocok untuk menemani waktu santai dan nugas.',
    price: 0,
    discount_price: null,
    sku: 'CB-CIL-SC',
    status: 'published',
    is_available: true,
    is_featured: true,
    seo_title: 'Cilin Sweet Cheese — ChickBites',
    seo_description: 'Bubuk keju dengan cita rasa gurih dan sedikit manis.',
    stock_quantity: 50,
    low_stock_threshold: 10,
    variants: [
      {
        id: 'var-sc-reg',
        product_id: 'prod-sweet-cheese',
        name: 'Regular Pack',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        sku: 'CB-CIL-SC-REG',
        is_available: true,
        sort_order: 1,
        stock_quantity: 50,
      },
    ],
    media: [],
  },
  {
    id: 'prod-spicy',
    category_id: 'cat-cilin',
    category: DEFAULT_CATEGORIES[0],
    name: 'Cilin Spicy',
    slug: 'cilin-spicy',
    short_description: 'Sensasi pedas untuk pecinta makanan pedas.',
    description:
      'Cilin (Cireng Kulit) dengan taburan bumbu pedas aromatik yang bikin nagih. Renyah di luar, kenyal nikmat di dalam.',
    price: 0,
    discount_price: null,
    sku: 'CB-CIL-SP',
    status: 'published',
    is_available: true,
    is_featured: true,
    seo_title: 'Cilin Spicy — ChickBites',
    seo_description: 'Sensasi pedas untuk pecinta makanan pedas.',
    stock_quantity: 50,
    low_stock_threshold: 10,
    variants: [
      {
        id: 'var-sp-reg',
        product_id: 'prod-spicy',
        name: 'Regular Pack',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        sku: 'CB-CIL-SP-REG',
        is_available: true,
        sort_order: 1,
        stock_quantity: 50,
      },
    ],
    media: [],
  },
  {
    id: 'prod-original-savory',
    category_id: 'cat-cilin',
    category: DEFAULT_CATEGORIES[0],
    name: 'Cilin Original Savory',
    slug: 'cilin-original-savory',
    short_description: 'Rasa asin gurih yang sederhana dan nikmat.',
    description:
      'Cilin (Cireng Kulit) klasik dengan bumbu asin gurih autentik. Pilihan aman yang selalu bikin pengen nambah.',
    price: 0,
    discount_price: null,
    sku: 'CB-CIL-OS',
    status: 'published',
    is_available: true,
    is_featured: true,
    seo_title: 'Cilin Original Savory — ChickBites',
    seo_description: 'Rasa asin gurih yang sederhana dan nikmat.',
    stock_quantity: 50,
    low_stock_threshold: 10,
    variants: [
      {
        id: 'var-os-reg',
        product_id: 'prod-original-savory',
        name: 'Regular Pack',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        sku: 'CB-CIL-OS-REG',
        is_available: true,
        sort_order: 1,
        stock_quantity: 50,
      },
    ],
    media: [],
  },
  {
    id: 'prod-spicy-cheese',
    category_id: 'cat-cilin',
    category: DEFAULT_CATEGORIES[0],
    name: 'Cilin Spicy Cheese',
    slug: 'cilin-spicy-cheese',
    short_description: 'Perpaduan keju gurih dengan sensasi pedas.',
    description:
      'Kombinasi creamy gurihnya keju dan hentakan pedas yang pas di setiap gigitan Cilin yang renyah.',
    price: 0,
    discount_price: null,
    sku: 'CB-CIL-SPC',
    status: 'published',
    is_available: true,
    is_featured: true,
    seo_title: 'Cilin Spicy Cheese — ChickBites',
    seo_description: 'Perpaduan keju gurih dengan sensasi pedas.',
    stock_quantity: 50,
    low_stock_threshold: 10,
    variants: [
      {
        id: 'var-spc-reg',
        product_id: 'prod-spicy-cheese',
        name: 'Regular Pack',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        sku: 'CB-CIL-SPC-REG',
        is_available: true,
        sort_order: 1,
        stock_quantity: 50,
      },
    ],
    media: [],
  },
  {
    id: 'prod-es-teh',
    category_id: 'cat-drinks',
    category: DEFAULT_CATEGORIES[1],
    name: 'Es Teh',
    slug: 'es-teh',
    short_description: 'Minuman teh dingin yang menyegarkan.',
    description:
      'Es Teh segar racikan pas untuk menetralkan gurih dan pedasnya Cilin ChickBites.',
    price: 0,
    discount_price: null,
    sku: 'CB-DRK-ET',
    status: 'published',
    is_available: true,
    is_featured: true,
    seo_title: 'Es Teh — ChickBites',
    seo_description: 'Minuman teh dingin yang menyegarkan.',
    stock_quantity: 50,
    low_stock_threshold: 10,
    variants: [
      {
        id: 'var-et-reg',
        product_id: 'prod-es-teh',
        name: 'Regular Cup',
        variant_type: 'Ukuran',
        price_adjustment: 0,
        sku: 'CB-DRK-ET-REG',
        is_available: true,
        sort_order: 1,
        stock_quantity: 50,
      },
    ],
    media: [],
  },
];
