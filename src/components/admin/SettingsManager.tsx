'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Upload } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';
import type { ContactInfo, QrisSettings } from '@/lib/types/commerce';

export function SettingsManager({
  initialQris,
  initialContact,
}: {
  initialQris: QrisSettings;
  initialContact: ContactInfo;
}) {
  const router = useRouter();
  const { showToast } = useToast();

  const [qrisActive, setQrisActive] = useState(initialQris.is_active);
  const [merchantName, setMerchantName] = useState(initialQris.merchant_name);
  const [qrisImageUrl, setQrisImageUrl] = useState(initialQris.qris_image_url);
  const [instructions, setInstructions] = useState(
    (initialQris.instructions || '').replace(/\\n/g, '\n')
  );
  const [expMinutes, setExpMinutes] = useState(String(initialQris.expiration_minutes || 1440));
  const [uploadingQris, setUploadingQris] = useState(false);

  const [whatsapp, setWhatsapp] = useState(initialContact.whatsapp);
  const [email, setEmail] = useState(initialContact.email);
  const [instagram, setInstagram] = useState(initialContact.instagram);
  const [location, setLocation] = useState(initialContact.location);

  const handleUploadQrisImage = async (file: File) => {
    setUploadingQris(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('folder', 'qris');
      fd.append('altText', 'Official CHICKBITES QRIS');
      const res = await fetch('/api/admin/media', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) {
        showToast('Upload QRIS Gagal', json.error || 'Format tidak valid', 'error');
      } else {
        setQrisImageUrl(json.item.public_url);
        showToast('Gambar QRIS Diunggah', 'Klik Simpan QRIS Settings untuk menerapkan.');
      }
    } finally {
      setUploadingQris(false);
    }
  };

  const saveQris = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'qris_settings',
        settingKey: 'qris_settings',
        value: {
          is_active: qrisActive,
          merchant_name: merchantName,
          qris_image_url: qrisImageUrl,
          instructions,
          expiration_minutes: Number(expMinutes || 1440),
        },
      }),
    });
    if (res.ok) {
      showToast('QRIS Settings Disimpan');
      router.refresh();
    } else {
      showToast('Gagal Menyimpan', 'Periksa hak akses admin', 'error');
    }
  };

  const saveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedWa = whatsapp.replace(/[^\d]/g, '');
    const waUrl = `https://wa.me/${cleanedWa.startsWith('0') ? `62${cleanedWa.slice(1)}` : cleanedWa}`;
    await fetch('/api/admin/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        target: 'website_setting',
        settingKey: 'contact_info',
        value: {
          whatsapp,
          whatsapp_url: waUrl,
          email,
          instagram,
          instagram_url: `https://www.instagram.com/${instagram.replace('@', '')}/`,
          location,
        },
      }),
    });
    showToast('Pengaturan Kontak Disimpan');
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
        Website & QRIS Settings
      </h1>

      <div className="grid gap-8 lg:grid-cols-12">
        <form
          onSubmit={saveQris}
          className="lg:col-span-7 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-2xl font-bold text-[#4A2615]">
              Official QRIS Configuration
            </h2>
            <label className="flex items-center gap-2 text-xs font-bold text-[#4A2615]">
              <input
                type="checkbox"
                checked={qrisActive}
                onChange={(e) => setQrisActive(e.target.checked)}
              />
              Aktifkan QRIS
            </label>
          </div>

          <div className="rounded-2xl border border-[#4A2615]/12 bg-[#FFF8EB] p-4 flex flex-col items-center gap-4">
            {qrisImageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={qrisImageUrl}
                alt="Official QRIS"
                className="max-h-60 w-auto rounded-xl object-contain bg-[#FFFFFF] p-2"
              />
            ) : (
              <p className="py-6 text-xs text-[#24201D]/65">
                Belum ada gambar QRIS resmi yang diunggah.
              </p>
            )}

            <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#4A2615] px-5 py-2 text-xs font-bold text-[#FFF8EB] hover:bg-[#E97826]">
              <Upload className="h-3.5 w-3.5" />
              {uploadingQris ? 'Mengunggah...' : 'Upload / Ganti Gambar QRIS'}
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleUploadQrisImage(f);
                }}
                className="sr-only"
              />
            </label>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Merchant Display Name</label>
              <input
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">
                Batas Waktu Bayar (Menit)
              </label>
              <input
                type="number"
                min={5}
                value={expMinutes}
                onChange={(e) => setExpMinutes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Instruksi Pembayaran</label>
            <textarea
              rows={4}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] p-3 text-xs"
            />
          </div>

          <button
            type="submit"
            className="rounded-full bg-[#E97826] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#4A2615]"
          >
            Simpan QRIS Settings
          </button>
        </form>

        <form
          onSubmit={saveContact}
          className="lg:col-span-5 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4 h-fit"
        >
          <h2 className="font-display text-2xl font-bold text-[#4A2615]">
            Contact & Store Info
          </h2>
          <div>
            <label className="block text-xs font-bold text-[#4A2615]">WhatsApp</label>
            <input
              value={whatsapp}
              onChange={(e) => setWhatsapp(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Email</label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Instagram</label>
            <input
              value={instagram}
              onChange={(e) => setInstagram(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#4A2615]">Location</label>
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-[#4A2615] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFF8EB]"
          >
            Simpan Info Kontak
          </button>
        </form>
      </div>
    </div>
  );
}
