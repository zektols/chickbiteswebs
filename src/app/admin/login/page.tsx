'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useToast } from '@/components/providers/ToastProvider';

export default function AdminLoginPage() {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      showToast(
        'Supabase Belum Dikonfigurasi',
        'Lengkapi NEXT_PUBLIC_SUPABASE_URL dan ANON_KEY di .env.local',
        'error'
      );
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      showToast('Login Berhasil', 'Memverifikasi hak akses admin...');
      router.push('/admin');
      router.refresh();
    } catch (err: unknown) {
      showToast(
        'Login Admin Gagal',
        err instanceof Error ? err.message : 'Periksa kredensial admin.',
        'error'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#4A2615] px-4 py-12">
      <div className="w-full max-w-md rounded-[2rem] border border-[#FFF8EB]/15 bg-[#FFF8EB] p-8 shadow-2xl">
        <div className="flex flex-col items-center text-center">
          <BrandLogo size="md" asLink={false} />
          <div className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#4A2615]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-[#4A2615]">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E97826]" />
            Admin Portal
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-[#4A2615]">
            Sign In to Operations
          </h1>
          <p className="mt-1 text-xs text-[#24201D]/70">
            Hanya akun dengan role Super Admin, Admin, Order Manager, atau Content Manager yang diizinkan masuk.
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-7 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
              Email Admin
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@chickbites.id"
              className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#4A2615]">
              Password
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFFFFF] px-4 py-3 text-sm focus:border-[#E97826] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-full bg-[#4A2615] py-3.5 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] transition hover:bg-[#E97826] disabled:opacity-50"
          >
            {loading ? 'Memverifikasi...' : 'Masuk Dashboard'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-semibold text-[#4A2615]/70 hover:text-[#E97826]">
            ← Kembali ke Storefront ChickBites
          </Link>
        </div>
      </div>
    </div>
  );
}
