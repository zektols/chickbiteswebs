import { z } from 'zod';

export const checkoutSchema = z
  .object({
    customerName: z.string().trim().min(2, 'Nama lengkap wajib diisi').max(120),
    whatsappNumber: z
      .string()
      .trim()
      .min(9, 'Nomor WhatsApp tidak valid')
      .max(20)
      .regex(/^[0-9+\s-]+$/, 'Nomor WhatsApp hanya boleh berisi angka'),
    email: z.string().trim().email('Format email tidak valid').or(z.literal('')).optional(),
    fulfillmentType: z.enum(['delivery', 'pickup']),
    deliveryAddress: z.string().trim().max(500).optional(),
    orderNotes: z.string().trim().max(500).optional(),
    discountCode: z.string().trim().max(40).optional(),
    items: z
      .array(
        z.object({
          productId: z.string().min(1),
          variantId: z.string().nullable().optional(),
          quantity: z.number().int().min(1).max(100),
        })
      )
      .min(1, 'Keranjang tidak boleh kosong'),
  })
  .refine(
    (data) =>
      data.fulfillmentType !== 'delivery' ||
      (data.deliveryAddress && data.deliveryAddress.trim().length >= 8),
    {
      message: 'Alamat pengiriman wajib diisi lengkap untuk opsi Delivery',
      path: ['deliveryAddress'],
    }
  );

export const surveySchema = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap wajib diisi').max(120),
  email: z.string().trim().email('Email tidak valid').or(z.literal('')).optional(),
  preferredProduct: z.enum(['Cilin', 'Es Teh', 'Both']),
  favoriteCilinFlavor: z.string().trim().max(80).optional(),
  snackFrequency: z.enum(['Every Day', 'A Few Times a Week', 'Occasionally']),
  reason: z.string().trim().min(3, 'Ceritakan alasanmu memilih menu tersebut').max(600),
});

export const reviewSchema = z.object({
  productId: z.string().nullable().optional(),
  customerName: z.string().trim().min(2, 'Nama wajib diisi').max(100),
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().min(5, 'Ulasan minimal 5 karakter').max(600),
});
