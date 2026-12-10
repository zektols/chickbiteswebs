# CHICKBITES — Food-Commerce & Admin Management Platform

**"SILIN, RENYAH, BIKIN NAGIH!"**

Platform digital e-commerce dan manajemen operasional untuk **CHICKBITES** (Cilin / Cireng Kulit) oleh mahasiswa Telkom University, Bandung.

## Tech Stack
- **Frontend**: Next.js (App Router), React, TypeScript, Tailwind CSS
- **3D Mascot**: Three.js, React Three Fiber, Drei
- **Animations**: GSAP + ScrollTrigger, Framer Motion
- **Backend & Storage**: Supabase (PostgreSQL, Auth, Storage, Row Level Security)

## Setup Instructions

### 1. Official Brand Logo
Simpan file logo resmi ChickBites (tanpa mengubah proporsi/maskot) di:
```text
public/images/chickbites-logo.png
```
Opsional: Jika sudah memiliki model 3D `.glb` resmi, simpan di `public/models/chick-mascot.glb`.

### 2. Environment Variables
Salin `.env.example` menjadi `.env.local` dan isi kredensial Supabase:
```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

### 3. Database Migration & Seed (Supabase SQL Editor)
Jalankan berurutan di Supabase SQL Editor:
1. `supabase/migrations/001_chickbites_schema.sql`
2. `supabase/seed.sql`

### 4. Grant First Super Admin
Setelah mendaftar akun melalui `/account` atau Supabase Auth, jalankan query berikut di SQL Editor:
```sql
INSERT INTO public.user_roles (user_id, role, is_active)
SELECT id, 'super_admin', TRUE
FROM public.profiles
WHERE email = 'email-admin@kamu.com'
ON CONFLICT (user_id, role) DO UPDATE SET is_active = TRUE;
```

### 5. Run Locally
```bash
npm install
npm run dev
```
Buka `http://localhost:3000` untuk storefront dan `http://localhost:3000/admin` untuk dashboard admin.

### 6. Deployment
- Production: https://chickbites-seven.vercel.app (Vercel, tim `nacong2`).
- Setiap push ke `main` otomatis ter-deploy lewat integrasi GitHub ↔ Vercel.
- Env yang wajib di Vercel: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`.
- Migration Supabase dijalankan berurutan: `001_chickbites_schema.sql`, `002_api_role_grants.sql`, lalu `seed.sql`.
