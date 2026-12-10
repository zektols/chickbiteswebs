import React from 'react';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { AdminShell } from '@/components/admin/AdminShell';

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const adminUser = await getAuthenticatedAdmin();

  // /admin/login renders without AdminShell; authenticated routes render inside AdminShell
  if (!adminUser) {
    return <>{children}</>;
  }

  return (
    <AdminShell
      adminName={adminUser.fullName}
      adminEmail={adminUser.email}
      primaryRole={adminUser.primaryRole}
      roles={adminUser.roles}
    >
      {children}
    </AdminShell>
  );
}
