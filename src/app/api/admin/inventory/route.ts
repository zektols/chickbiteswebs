import { NextResponse } from 'next/server';
import { createAdminSupabaseClient } from '@/lib/supabase/admin';
import { getAuthenticatedAdmin } from '@/lib/auth/permissions';
import { createAdminNotification, recordActivityLog } from '@/lib/auth/audit';

export async function GET() {
  const adminUser = await getAuthenticatedAdmin('inventory');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ inventory: [], movements: [] });

  const [{ data: inventory }, { data: movements }] = await Promise.all([
    admin
      .from('inventory')
      .select(
        `
        *,
        product:products(id, name, sku, is_available),
        variant:product_variants(id, name)
      `
      )
      .order('updated_at', { ascending: false }),
    admin
      .from('inventory_movements')
      .select(
        `
        *,
        product:products(name)
      `
      )
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  return NextResponse.json({ inventory: inventory ?? [], movements: movements ?? [] });
}

export async function PATCH(request: Request) {
  const adminUser = await getAuthenticatedAdmin('inventory');
  if (!adminUser) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const admin = createAdminSupabaseClient();
  if (!admin) return NextResponse.json({ error: 'DB unavailable' }, { status: 503 });

  const body = await request.json();
  const { inventoryId, delta, newThreshold, reason, movementType } = body as {
    inventoryId: string;
    delta?: number;
    newThreshold?: number;
    reason?: string;
    movementType?: 'restock' | 'adjustment';
  };

  const { data: inv } = await admin
    .from('inventory')
    .select('*, product:products(name)')
    .eq('id', inventoryId)
    .maybeSingle();

  if (!inv) return NextResponse.json({ error: 'Inventory tidak ditemukan' }, { status: 404 });

  const updates: Record<string, unknown> = {};
  if (typeof newThreshold === 'number' && newThreshold >= 0) {
    updates.low_stock_threshold = newThreshold;
  }

  if (typeof delta === 'number' && delta !== 0) {
    const newQty = Math.max(0, inv.stock_quantity + delta);
    updates.stock_quantity = newQty;

    await admin.from('inventory_movements').insert({
      inventory_id: inv.id,
      product_id: inv.product_id,
      variant_id: inv.variant_id,
      movement_type: movementType || (delta > 0 ? 'restock' : 'adjustment'),
      quantity_delta: delta,
      previous_quantity: inv.stock_quantity,
      new_quantity: newQty,
      reason: reason || 'Penyesuaian stok manual admin',
      actor_id: adminUser.userId,
    });

    const prodName = (inv.product as { name?: string })?.name || 'Produk';
    if (newQty <= (newThreshold ?? inv.low_stock_threshold)) {
      await createAdminNotification({
        type: 'low_inventory',
        title: `Stok Menipis: ${prodName}`,
        message: `Sisa stok saat ini ${newQty} unit.`,
        relatedEntity: 'inventory',
        relatedId: inv.id,
      });
    }
  }

  await admin.from('inventory').update(updates).eq('id', inv.id);

  await recordActivityLog({
    actorId: adminUser.userId,
    actorEmail: adminUser.email,
    actorRole: adminUser.primaryRole,
    action: 'adjust_inventory',
    entityType: 'inventory',
    entityId: inv.id,
    details: { delta, newThreshold, reason },
  });

  return NextResponse.json({ ok: true });
}
