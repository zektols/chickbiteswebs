import { createAdminSupabaseClient } from '@/lib/supabase/admin';

export async function recordActivityLog(params: {
  actorId?: string | null;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  entityType: string;
  entityId?: string;
  details?: Record<string, unknown>;
}) {
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  await admin.from('activity_logs').insert({
    actor_id: params.actorId ?? null,
    actor_email: params.actorEmail ?? '',
    actor_role: params.actorRole ?? '',
    action: params.action,
    entity_type: params.entityType,
    entity_id: params.entityId ?? '',
    details: params.details ?? {},
  });
}

export async function createAdminNotification(params: {
  type: string;
  title: string;
  message: string;
  relatedEntity?: string;
  relatedId?: string;
}) {
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  await admin.from('admin_notifications').insert({
    type: params.type,
    title: params.title,
    message: params.message,
    related_entity: params.relatedEntity ?? '',
    related_id: params.relatedId ?? '',
  });
}

export async function createCustomerNotification(params: {
  userId?: string | null;
  type: string;
  title: string;
  message: string;
  linkUrl?: string;
}) {
  if (!params.userId) return;
  const admin = createAdminSupabaseClient();
  if (!admin) return;

  await admin.from('notifications').insert({
    user_id: params.userId,
    audience: 'customer',
    type: params.type,
    title: params.title,
    message: params.message,
    link_url: params.linkUrl ?? '',
  });
}
