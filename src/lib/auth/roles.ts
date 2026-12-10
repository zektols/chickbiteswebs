import type { AdminRole } from '@/lib/types/commerce';

export const ADMIN_ROLES: AdminRole[] = [
  'super_admin',
  'admin',
  'order_manager',
  'content_manager',
];

export const ROLE_PERMISSIONS: Record<
  AdminRole,
  {
    overview: boolean;
    orders: boolean;
    payments: boolean;
    products: boolean;
    inventory: boolean;
    media: boolean;
    cms: boolean;
    customers: boolean;
    survey: boolean;
    reports: boolean;
    settings: boolean;
    team: boolean;
    logs: boolean;
  }
> = {
  super_admin: {
    overview: true,
    orders: true,
    payments: true,
    products: true,
    inventory: true,
    media: true,
    cms: true,
    customers: true,
    survey: true,
    reports: true,
    settings: true,
    team: true,
    logs: true,
  },
  admin: {
    overview: true,
    orders: true,
    payments: true,
    products: true,
    inventory: true,
    media: true,
    cms: true,
    customers: true,
    survey: true,
    reports: true,
    settings: true,
    team: false,
    logs: true,
  },
  order_manager: {
    overview: true,
    orders: true,
    payments: true,
    products: false,
    inventory: true,
    media: false,
    cms: false,
    customers: true,
    survey: false,
    reports: true,
    settings: false,
    team: false,
    logs: false,
  },
  content_manager: {
    overview: true,
    orders: false,
    payments: false,
    products: true,
    inventory: false,
    media: true,
    cms: true,
    customers: false,
    survey: true,
    reports: false,
    settings: false,
    team: false,
    logs: false,
  },
};
