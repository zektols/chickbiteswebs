'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { useToast } from '@/components/providers/ToastProvider';

interface TeamMemberRow {
  id: string;
  role: string;
  is_active: boolean;
  profile: {
    id: string;
    full_name: string;
    email: string;
  } | null;
}

export function TeamAccessManager({
  members,
}: {
  members: TeamMemberRow[];
}) {
  const router = useRouter();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'admin' | 'order_manager' | 'content_manager' | 'super_admin'>('admin');
  const [busy, setBusy] = useState(false);

  const createMember = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await fetch('/api/admin/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, fullName, password, role }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast('Gagal Menambah Anggota', json.error || 'Periksa input', 'error');
      } else {
        showToast('Anggota Tim Ditambahkan');
        setEmail('');
        setFullName('');
        setPassword('');
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  };

  const toggleActive = async (roleId: string, current: boolean) => {
    await fetch('/api/admin/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ roleId, isActive: !current }),
    });
    showToast('Status Akses Diperbarui');
    router.refresh();
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Team & Role Access Control
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Khusus Super Admin: tambah anggota tim dan kelola izin role.
        </p>
      </div>

      <form
        onSubmit={createMember}
        className="grid gap-3 rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF] p-6 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          required
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Email anggota"
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
        />
        <input
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Nama lengkap"
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
        />
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password (jika user baru)"
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs"
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value as typeof role)}
          className="rounded-xl border border-[#4A2615]/15 bg-[#FFF8EB] px-3 py-2 text-xs font-semibold"
        >
          <option value="super_admin">Super Admin</option>
          <option value="admin">Admin</option>
          <option value="order_manager">Order Manager</option>
          <option value="content_manager">Content Manager</option>
        </select>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#4A2615] px-4 py-2 text-xs font-bold text-[#FFF8EB] hover:bg-[#E97826]"
        >
          <UserPlus className="h-3.5 w-3.5" />
          Assign Role
        </button>
      </form>

      <div className="overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
            <tr>
              <th className="px-4 py-3">Admin</th>
              <th className="px-4 py-3">Email</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#4A2615]/10">
            {members.map((m) => (
              <tr key={m.id}>
                <td className="px-4 py-3 font-bold text-[#4A2615]">
                  {m.profile?.full_name || '-'}
                </td>
                <td className="px-4 py-3">{m.profile?.email || '-'}</td>
                <td className="px-4 py-3 font-mono-code uppercase text-[#E97826] font-bold">
                  {m.role}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-bold ${
                      m.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-700'
                    }`}
                  >
                    {m.is_active ? 'Active' : 'Revoked'}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleActive(m.id, m.is_active)}
                    className="font-bold text-[#4A2615] underline"
                  >
                    {m.is_active ? 'Deactivate' : 'Activate'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
