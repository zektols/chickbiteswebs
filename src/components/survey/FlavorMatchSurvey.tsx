'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, Sparkles } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

const PRODUCT_OPTIONS = [
  { value: 'Cilin', title: 'Cilin', desc: 'Cireng Kulit super renyah dengan bumbu tabur.' },
  { value: 'Es Teh', title: 'Es Teh', desc: 'Minuman teh dingin menyegarkan.' },
  { value: 'Both', title: 'Both', desc: 'Paket lengkap Cilin renyah + Es Teh segar!' },
] as const;

const FLAVOR_OPTIONS = [
  { value: 'Original', title: 'Original', desc: 'Asin gurih klasik yang renyah autentik.' },
  { value: 'Balado', title: 'Balado (Bumbu Tabur)', desc: 'Pedas manis gurih bumbu tabur balado.' },
  { value: 'Keju', title: 'Keju (Bumbu Tabur)', desc: 'Bumbu tabur keju gurih creamy.' },
  { value: 'BBQ', title: 'BBQ (Bumbu Tabur)', desc: 'Bumbu tabur BBQ smokey yang kaya rasa.' },
  { value: 'Rumput Laut', title: 'Rumput Laut (Bumbu Tabur)', desc: 'Gurih umami bumbu tabur rumput laut.' },
  { value: 'Jagung Manis', title: 'Jagung Manis (Bumbu Tabur)', desc: 'Manis gurih bumbu tabur jagung manis.' },
] as const;

const FREQUENCY_OPTIONS = [
  { value: 'Every Day', title: 'Every Day', desc: 'Ngemil adalah bagian dari rutinitas harian.' },
  { value: 'A Few Times a Week', title: 'A Few Times a Week', desc: 'Beberapa kali seminggu saat santai atau nugas.' },
  { value: 'Occasionally', title: 'Occasionally', desc: 'Sesekali saat lagi pengen yang renyah.' },
] as const;

export function FlavorMatchSurvey() {
  const { showToast } = useToast();
  const [step, setStep] = useState(0);
  const [preferredProduct, setPreferredProduct] = useState<'Cilin' | 'Es Teh' | 'Both'>('Cilin');
  const [favoriteFlavor, setFavoriteFlavor] = useState<string>('Original');
  const [frequency, setFrequency] = useState<'Every Day' | 'A Few Times a Week' | 'Occasionally'>('A Few Times a Week');
  const [reason, setReason] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [resultSlug, setResultSlug] = useState<string | null>(null);

  const totalSteps = 5;
  const progress = Math.round(((step + 1) / totalSteps) * 100);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/survey', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          email,
          preferredProduct,
          favoriteCilinFlavor: preferredProduct === 'Es Teh' ? '' : favoriteFlavor,
          snackFrequency: frequency,
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Periksa Isian Survey', json.error || 'Lengkapi data yang diperlukan', 'error');
        return;
      }
      setResultSlug(json.recommendedSlug || 'cilin-spicy-cheese');
      showToast('Terima Kasih!', 'Rekomendasi rasa ChickBites kamu sudah siap.');
    } catch {
      showToast('Kesalahan', 'Gagal menyimpan jawaban survey.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (resultSlug) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="rounded-[2.25rem] border border-[#4A2615]/15 bg-[#FFFFFF] p-8 sm:p-12 text-center shadow-xl shadow-[#4A2615]/5"
        >
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#FFD45D] text-[#4A2615]">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
            YOUR PERSONALIZED MATCH
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold text-[#4A2615]">
            Terima Kasih, {fullName}!
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#24201D]/75">
            Berdasarkan preferensimu ({preferredProduct}
            {preferredProduct !== 'Es Teh' ? ` • ${favoriteFlavor}` : ''}), rekomendasi menu paling pas untukmu sudah siap dicoba!
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link
              href={`/menu/${resultSlug}`}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-7 py-3.5 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] hover:bg-[#E97826]"
            >
              Lihat Menu Rekomendasi
              <ArrowRight className="h-4 w-4" />
            </Link>
            <button
              type="button"
              onClick={() => {
                setResultSlug(null);
                setStep(0);
                setReason('');
              }}
              className="rounded-full border border-[#4A2615]/20 px-6 py-3.5 text-xs font-bold uppercase tracking-widest text-[#4A2615]"
            >
              Isi Ulang Survey
            </button>
          </div>
        </motion.div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-[#E97826]">
          <Sparkles className="h-3.5 w-3.5" />
          INTERACTIVE TASTE SURVEY
        </span>
        <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-[#4A2615] sm:text-5xl">
          FIND YOUR FLAVOR MATCH.
        </h1>
      </div>

      {/* Progress Bar */}
      <div className="mt-8">
        <div className="flex justify-between text-xs font-bold text-[#4A2615]/70">
          <span>
            Langkah {step + 1} dari {totalSteps}
          </span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#4A2615]/10">
          <div
            className="h-full rounded-full bg-[#E97826] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-8 rounded-[2rem] border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-10 shadow-sm"
      >
        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div
              key="step-0"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A2615]">
                1. Mana yang paling kamu suka?
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {PRODUCT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPreferredProduct(opt.value)}
                    className={`rounded-2xl border p-5 text-left transition ${
                      preferredProduct === opt.value
                        ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                        : 'border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615] hover:border-[#E97826]'
                    }`}
                  >
                    <p className="font-display text-xl font-bold">{opt.title}</p>
                    <p className="mt-1.5 text-xs opacity-80">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div
              key="step-1"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A2615]">
                2. Kalau memilih Cilin, rasa mana favoritmu?
              </h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {FLAVOR_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFavoriteFlavor(opt.value)}
                    className={`rounded-2xl border p-5 text-left transition ${
                      favoriteFlavor === opt.value
                        ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                        : 'border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615] hover:border-[#E97826]'
                    }`}
                  >
                    <p className="font-display text-xl font-bold">{opt.title}</p>
                    <p className="mt-1.5 text-xs opacity-80">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step-2"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-5"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A2615]">
                3. Seberapa sering kamu menikmati camilan?
              </h2>
              <div className="grid gap-4 sm:grid-cols-3">
                {FREQUENCY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFrequency(opt.value)}
                    className={`rounded-2xl border p-5 text-left transition ${
                      frequency === opt.value
                        ? 'border-[#4A2615] bg-[#4A2615] text-[#FFF8EB]'
                        : 'border-[#4A2615]/15 bg-[#FFF8EB] text-[#4A2615] hover:border-[#E97826]'
                    }`}
                  >
                    <p className="font-display text-lg font-bold">{opt.title}</p>
                    <p className="mt-1.5 text-xs opacity-80">{opt.desc}</p>
                  </button>
                ))}
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step-3"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A2615]">
                4. Kenapa kamu memilih menu tersebut?
              </h2>
              <textarea
                required
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Misal: Suka tekstur yang renyah dan rasa kejunya pas buat teman nugas..."
                className="w-full rounded-2xl border border-[#4A2615]/15 bg-[#FFF8EB] p-4 text-sm focus:border-[#E97826] focus:outline-none"
              />
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step-4"
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              className="space-y-4"
            >
              <h2 className="font-display text-2xl font-bold text-[#4A2615]">
                5. Informasi Singkat Kamu
              </h2>
              <div>
                <label className="block text-xs font-bold text-[#4A2615]">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama lengkap kamu"
                  className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A2615]">
                  Email Address (Opsional)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 text-sm"
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="mt-8 flex items-center justify-between border-t border-[#4A2615]/10 pt-6">
          <button
            type="button"
            disabled={step === 0}
            onClick={() => setStep((s) => Math.max(0, s - 1))}
            className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/20 px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#4A2615] disabled:opacity-35"
          >
            <ArrowLeft className="h-4 w-4" />
            Sebelumnya
          </button>

          {step < totalSteps - 1 ? (
            <button
              type="button"
              onClick={() => {
                if (step === 3 && reason.trim().length < 3) {
                  showToast('Isi Alasan Dulu', 'Minimal 3 karakter ya.', 'info');
                  return;
                }
                setStep((s) => Math.min(totalSteps - 1, s + 1));
              }}
              className="inline-flex items-center gap-2 rounded-full bg-[#4A2615] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] hover:bg-[#E97826]"
            >
              Lanjut
              <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-full bg-[#E97826] px-7 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#4A2615] disabled:opacity-50"
            >
              {submitting ? 'Mengirim...' : 'Lihat Hasil Match'}
              <CheckCircle2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
