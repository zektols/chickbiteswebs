'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Bell, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { useToast } from '@/components/providers/ToastProvider';
import {
  formatDateTimeID,
  formatExactIDR,
  formatOrderStatusLabel,
  formatPaymentStatusLabel,
} from '@/lib/utils/format';

interface AddressRow {
  id: string;
  label: string;
  recipient_name: string;
  whatsapp_number: string;
  address_line: string;
  is_default: boolean;
}

interface OrderSummaryRow {
  id: string;
  order_number: string;
  grand_total: number;
  payment_status: string;
  order_status: string;
  created_at: string;
}

interface NotificationRow {
  id: string;
  title: string;
  message: string;
  link_url: string;
  is_read: boolean;
  created_at: string;
}

export function CustomerAccountView({
  configured,
  user,
  profile,
  addresses,
  orders,
  notifications,
}: {
  configured: boolean;
  user: { id: string; email: string } | null;
  profile: { full_name: string; whatsapp_number: string } | null;
  addresses: AddressRow[];
  orders: OrderSummaryRow[];
  notifications: NotificationRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regWa, setRegWa] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Order lookup for guests
  const [lookupCode, setLookupCode] = useState('');

  // Profile form state
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [waNumber, setWaNumber] = useState(profile?.whatsapp_number || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Address form state
  const [addrLabel, setAddrLabel] = useState('Kos / Rumah');
  const [addrLine, setAddrLine] = useState('');
  const [addingAddr, setAddingAddr] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      showToast('Supabase Belum Dikonfigurasi', 'Isi .env.local terlebih dahulu.', 'error');
      return;
    }

    setAuthLoading(true);
    try {
      if (authMode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        showToast('Berhasil Masuk');
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: regName,
              whatsapp_number: regWa,
            },
          },
        });
        if (error) throw error;
        showToast('Akun Terdaftar', 'Silakan cek email atau langsung login.');
      }
      router.refresh();
    } catch (err: unknown) {
      showToast(
        'Autentikasi Gagal',
        err instanceof Error ? err.message : 'Periksa email dan password',
        'error'
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.auth.signOut();
    showToast('Berhasil Keluar');
    router.refresh();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || !user) return;
    setSavingProfile(true);
    const { error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, whatsapp_number: waNumber })
      .eq('id', user.id);
    setSavingProfile(false);
    if (error) {
      showToast('Gagal Menyimpan', error.message, 'error');
    } else {
      showToast('Profil Diperbarui');
      router.refresh();
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase || !user || !addrLine.trim()) return;
    setAddingAddr(true);
    const { error } = await supabase.from('addresses').insert({
      user_id: user.id,
      label: addrLabel,
      recipient_name: fullName || user.email,
      whatsapp_number: waNumber || '-',
      address_line: addrLine,
      is_default: addresses.length === 0,
    });
    setAddingAddr(false);
    if (error) {
      showToast('Gagal Menambah Alamat', error.message, 'error');
    } else {
      setAddrLine('');
      showToast('Alamat Disimpan');
      router.refresh();
    }
  };

  const handleDeleteAddress = async (id: string) => {
    const supabase = createClient();
    if (!supabase) return;
    await supabase.from('addresses').delete().eq('id', id);
    router.refresh();
  };

  if (!user) {
    return (
      <section className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8">
            <div className="flex gap-2 rounded-full bg-[#FFF8EB] p-1">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${
                  authMode === 'login' ? 'bg-[#4A2615] text-[#FFF8EB]' : 'text-[#4A2615]'
                }`}
              >
                Login
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 rounded-full py-2 text-xs font-bold uppercase tracking-wider transition ${
                  authMode === 'register' ? 'bg-[#4A2615] text-[#FFF8EB]' : 'text-[#4A2615]'
                }`}
              >
                Register
              </button>
            </div>

            <h1 className="mt-6 font-display text-3xl font-bold text-[#4A2615]">
              {authMode === 'login' ? 'Selamat Datang Kembali' : 'Buat Akun ChickBites'}
            </h1>
            {!configured && (
              <p className="mt-2 text-xs text-amber-800 bg-amber-50 rounded-xl p-3">
                Supabase Auth belum aktif di <code className="font-mono-code">.env.local</code>.
              </p>
            )}

            <form onSubmit={handleAuth} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <>
                  <div>
                    <label className="block text-xs font-bold text-[#4A2615]">
                      Nama Lengkap
                    </label>
                    <input
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-2.5 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#4A2615]">
                      Nomor WhatsApp
                    </label>
                    <input
                      required
                      value={regWa}
                      onChange={(e) => setRegWa(e.target.value)}
                      placeholder="0812xxxxxxxx"
                      className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-2.5 text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-bold text-[#4A2615]">Email</label>
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-2.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#4A2615]">Password</label>
                <input
                  required
                  type="password"
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-2.5 text-sm"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-full bg-[#4A2615] py-3.5 text-xs font-bold uppercase tracking-widest text-[#FFF8EB] hover:bg-[#E97826] disabled:opacity-50"
              >
                {authLoading
                  ? 'Memproses...'
                  : authMode === 'login'
                    ? 'Masuk ke Akun'
                    : 'Daftar Sekarang'}
              </button>
            </form>
          </div>

          <div className="lg:col-span-6 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
                GUEST ORDER TRACKER
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-[#4A2615]">
                Lacak Pesanan dengan Order ID
              </h2>
              <p className="mt-2 text-sm text-[#24201D]/75">
                Sudah checkout tanpa login? Masukkan Order ID kamu (contoh: <code className="font-mono-code">CB-2026-00001</code>) untuk melihat status pembayaran QRIS dan pengiriman.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (lookupCode.trim()) {
                    router.push(`/account/orders/${lookupCode.trim().toUpperCase()}`);
                  }
                }}
                className="mt-6 flex gap-2"
              >
                <input
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="CB-2026-00001"
                  className="flex-1 rounded-full border border-[#4A2615]/15 bg-[#FFF8EB] px-4 py-3 font-mono-code text-sm uppercase"
                />
                <button
                  type="submit"
                  className="rounded-full bg-[#E97826] px-6 py-3 text-xs font-bold uppercase tracking-wider text-[#FFFFFF] hover:bg-[#4A2615]"
                >
                  Lacak
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-[#E97826]">
            CUSTOMER ACCOUNT
          </p>
          <h1 className="mt-1 font-display text-4xl font-extrabold text-[#4A2615]">
            Halo, {profile?.full_name || user.email}
          </h1>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-full border border-[#4A2615]/20 bg-[#FFFFFF] px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-[#4A2615] hover:border-red-500 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" />
          Logout
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Profile & Addresses */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4"
          >
            <div className="flex items-center gap-2 text-[#4A2615]">
              <User className="h-5 w-5 text-[#E97826]" />
              <h2 className="font-display text-xl font-bold">Profil & WhatsApp</h2>
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Email</label>
              <input
                disabled
                value={user.email}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/10 bg-[#FFF8EB]/60 px-3.5 py-2.5 text-sm text-[#24201D]/60"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Nama Lengkap</label>
              <input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[#4A2615]">Nomor WhatsApp</label>
              <input
                value={waNumber}
                onChange={(e) => setWaNumber(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3.5 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="rounded-full bg-[#4A2615] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-[#FFF8EB] hover:bg-[#E97826]"
            >
              {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
            </button>
          </form>

          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#4A2615]">
              <MapPin className="h-5 w-5 text-[#E97826]" />
              <h2 className="font-display text-xl font-bold">Alamat Tersimpan</h2>
            </div>
            {addresses.length === 0 ? (
              <p className="text-xs text-[#24201D]/65">Belum ada alamat tersimpan.</p>
            ) : (
              <div className="space-y-2.5">
                {addresses.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-start justify-between gap-2 rounded-2xl bg-[#FFF8EB] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#4A2615]">{a.label}</p>
                      <p className="mt-0.5 text-[#24201D]/80">{a.address_line}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(a.id)}
                      className="text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAddAddress} className="space-y-2.5 border-t border-[#4A2615]/10 pt-4">
              <input
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (mis. Kos Sukabirus)"
                className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
              />
              <textarea
                rows={2}
                value={addrLine}
                onChange={(e) => setAddrLine(e.target.value)}
                placeholder="Alamat lengkap..."
                className="w-full rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                disabled={addingAddr}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#4A2615]/20 px-4 py-2 text-xs font-bold text-[#4A2615] hover:bg-[#FFF8EB]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Alamat
              </button>
            </form>
          </div>
        </div>

        {/* Orders & Notifications */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#4A2615]">
              <Package className="h-5 w-5 text-[#E97826]" />
              <h2 className="font-display text-xl font-bold">Riwayat Pesanan</h2>
            </div>

            {orders.length === 0 ? (
              <div className="rounded-2xl bg-[#FFF8EB] p-6 text-center text-sm text-[#24201D]/70">
                Kamu belum memiliki pesanan.{' '}
                <Link href="/menu" className="font-bold text-[#E97826] underline">
                  Pesan Cilin sekarang →
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((o) => (
                  <Link
                    key={o.id}
                    href={`/account/orders/${o.order_number}`}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#4A2615]/10 bg-[#FFF8EB]/60 p-4 transition hover:border-[#E97826]"
                  >
                    <div>
                      <p className="font-mono-code text-sm font-bold text-[#4A2615]">
                        {o.order_number}
                      </p>
                      <p className="text-xs text-[#24201D]/65">
                        {formatDateTimeID(o.created_at)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-[#E97826]">
                        {formatExactIDR(o.grand_total)}
                      </p>
                      <p className="text-[11px] font-semibold text-[#4A2615]">
                        {formatOrderStatusLabel(o.order_status)} •{' '}
                        {formatPaymentStatusLabel(o.payment_status)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#4A2615]">
              <Bell className="h-5 w-5 text-[#E97826]" />
              <h2 className="font-display text-xl font-bold">Notifikasi</h2>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-[#24201D]/65">Belum ada notifikasi baru.</p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-2xl border border-[#4A2615]/10 bg-[#FFF8EB]/50 p-3.5 text-xs"
                  >
                    <p className="font-bold text-[#4A2615]">{n.title}</p>
                    <p className="mt-0.5 text-[#24201D]/75">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
