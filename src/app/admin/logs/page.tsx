import React from 'react';
import { redirect } from 'next/navigation';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { formatDateTimeID } from '@/lib/utils/format';

export const dynamic = 'force-dynamic';

export default async function AdminLogsPage() {
  const adminUser = await getAuthenticatedAdmin('logs');
  if (!adminUser) redirect('/admin');

  const admin = createAdminSupabaseClient();
  const { data: logs } = admin
    ? await admin
        .from('activity_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100)
    : { data: [] };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-extrabold text-[#4A2615]">
          Activity Logs
        </h1>
        <p className="text-xs text-[#24201D]/65">
          Audit trail permanen untuk setiap perubahan produk, stok, status order, verifikasi pembayaran, QRIS, dan akses tim.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-[#4A2615]/12 bg-[#FFFFFF]">
        {!logs || logs.length === 0 ? (
          <div className="p-12 text-center text-sm text-[#24201D]/65">
            Belum ada catatan aktivitas admin.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#4A2615]/10 bg-[#FFF8EB]/60 uppercase text-[#4A2615]/70">
                <tr>
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Admin</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#4A2615]/10">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-3 text-[#24201D]/70">
                      {formatDateTimeID(log.created_at)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#4A2615]">
                      {log.actor_email || '-'}
                    </td>
                    <td className="px-4 py-3 font-mono-code uppercase text-[#E97826]">
                      {log.actor_role || '-'}
                    </td>
                    <td className="px-4 py-3 font-bold">{log.action}</td>
                    <td className="px-4 py-3 font-mono-code">
                      {log.entity_type} {log.entity_id ? `(${log.entity_id})` : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
