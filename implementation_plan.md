# Implementation Plan - MicroHub Production Integration

This document outlines the final technical integration, database setup, and production preparation for the MicroHub Classifieds application. The app connects a React 18 frontend (Vite/TypeScript/Tailwind v4) with a Supabase backend.

## Proposed SQL Schema (Supabase)

Below is the complete SQL script to set up tables, triggers, and full-text search in Supabase. It features:
- A `users` table linked to Supabase Auth (`auth.users`).
- A `comercios_perfiles` table storing merchant details, subscription status, and configurations.
- A `posts_demanda` table for neighbors looking for services.
- An `offers` table for merchant-offered promotions/services.
- A trigger function `handle_new_user()` to automatically sync new signups from Supabase Auth to our public users/profiles.
- Full-Text Search indexes on `comercios_perfiles` and `posts_demanda`.

```sql
-- 1. Create custom enum or check constraints for roles and plan statuses
-- We will use check constraints for ease of management via Supabase client.

-- 2. Create users table (ligado a auth.users)
create table public.users (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  role text not null check (role in ('demandante', 'ofertante', 'admin')),
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on users
alter table public.users enable row level security;

-- 3. Create comercios_perfiles table
create table public.comercios_perfiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null unique,
  nombre_negocio text not null,
  rubro text not null,
  plan_estado text not null check (plan_estado in ('activo', 'gracia', 'bloqueado')) default 'gracia',
  plan_tipo text not null check (plan_tipo in ('basico', 'premium')) default 'basico',
  direccion text,
  google_maps_link text,
  views_today integer default 0 not null,
  new_orders integer default 0 not null,
  avatar text,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on comercios_perfiles
alter table public.comercios_perfiles enable row level security;

-- 4. Create categories table (global list)
create table public.categories (
  id text primary key,
  name text unique not null,
  icon text not null default 'storefront',
  color_bg text not null default 'bg-indigo-50 hover:bg-indigo-100',
  color_text text not null default 'text-indigo-600'
);

-- Enable RLS on categories
alter table public.categories enable row level security;

-- 5. Create offers table (comercios ofertas/productos)
create table public.offers (
  id uuid primary key default gen_random_uuid(),
  comercio_id uuid references public.comercios_perfiles(id) on delete cascade not null,
  title text not null,
  price text not null,
  image_url text,
  category text not null,
  is_paused boolean default false not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on offers
alter table public.offers enable row level security;

-- 6. Create posts_demanda table (needs/solicitudes de vecinos)
create table public.posts_demanda (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  descripcion text not null, -- maps to demand title
  categoria text not null,
  imagen_url text,
  location text not null,
  created_by text not null, -- display name
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Enable RLS on posts_demanda
alter table public.posts_demanda enable row level security;

-- 7. Setup automatic row insertion trigger when a new auth user is created
create or replace function public.handle_new_user()
returns trigger as $$
declare
  user_role text;
  business_name text;
  business_rubro text;
  business_plan text;
begin
  user_role := coalesce(new.raw_user_meta_data->>'role', 'demandante');
  business_name := coalesce(new.raw_user_meta_data->>'nombre_negocio', 'Nuevo Comercio');
  business_rubro := coalesce(new.raw_user_meta_data->>'rubro', 'Gastronomía');
  business_plan := coalesce(new.raw_user_meta_data->>'plan_tipo', 'basico');

  -- Insert into public.users
  insert into public.users (id, email, role, created_at)
  values (new.id, new.email, user_role, new.created_at);

  -- If the user is a merchant, initialize their profile
  if user_role = 'ofertante' then
    insert into public.comercios_perfiles (
      user_id,
      nombre_negocio,
      rubro,
      plan_estado,
      plan_tipo,
      direccion,
      google_maps_link,
      avatar
    ) values (
      new.id,
      business_name,
      business_rubro,
      'gracia', -- Default to grace period (7 days trial)
      business_plan,
      'Frías, Santiago del Estero',
      '',
      'https://images.unsplash.com/photo-1528698827591-e19ccd7bc23d?auto=format&fit=crop&w=150&h=150&q=80'
    );
  end if;

  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 8. Full-Text Search Indexes
-- Add search vector to comercios_perfiles
alter table public.comercios_perfiles add column fts_vector tsvector generated always as (
  to_tsvector('spanish', coalesce(nombre_negocio, '') || ' ' || coalesce(rubro, '') || ' ' || coalesce(direccion, ''))
) stored;

create index comercios_perfiles_fts_idx on public.comercios_perfiles using gin(fts_vector);

-- Add search vector to posts_demanda
alter table public.posts_demanda add column fts_vector tsvector generated always as (
  to_tsvector('spanish', coalesce(descripcion, '') || ' ' || coalesce(categoria, '') || ' ' || coalesce(created_by, '') || ' ' || coalesce(location, ''))
) stored;

create index posts_demanda_fts_idx on public.posts_demanda using gin(fts_vector);

-- 9. Row Level Security (RLS) Policies
-- Grant read permission to everyone, insert/update to authenticated owners
create policy "Allow public read on users" on public.users for select using (true);
create policy "Allow auth users to update their user details" on public.users for update using (auth.uid() = id);

create policy "Allow public read on profiles" on public.comercios_perfiles for select using (true);
create policy "Allow merchants to update their own profile" on public.comercios_perfiles for update using (auth.uid() = user_id);
create policy "Allow admins to update profiles" on public.comercios_perfiles for update using (
  exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin')
);

create policy "Allow public read on categories" on public.categories for select using (true);
create policy "Allow auth to insert categories" on public.categories for insert with check (auth.role() = 'authenticated');

create policy "Allow public read on offers" on public.offers for select using (true);
create policy "Allow merchants to manage their own offers" on public.offers for all using (
  exists (
    select 1 from public.comercios_perfiles 
    where comercios_perfiles.id = offers.comercio_id 
      and comercios_perfiles.user_id = auth.uid()
  )
);

create policy "Allow public read on posts" on public.posts_demanda for select using (true);
create policy "Allow logged users to create posts" on public.posts_demanda for insert with check (auth.uid() = user_id);
create policy "Allow authors to update/delete their posts" on public.posts_demanda for all using (auth.uid() = user_id);
```

---

## Proposed Changes

We will restructure the application by separating concerns into modular files.

### Supabase Integration layer

#### [NEW] [supabase.ts](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/lib/supabase.ts)
Instantiates the Supabase client using environmental variables loaded strictly from `.env` (`VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`).

#### [NEW] [SupabaseContext.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/context/SupabaseContext.tsx)
Provides a global `SupabaseContext` to handle:
- Active authentication session (`user`, `session`, `role`).
- Shared categories, offers, demands, and system logs synced from Supabase.
- Full-text search and category filter operations performed server-side with `supabase.from()`.
- Auto-expiring queries for demands (filtering those older than 5 days).
- Simulated Mercado Pago webhook that updates a commerce's plan status to `'activo'` in the database via Supabase.
- Creation of dynamic categories when a merchant registers with rubro "Otro".

### App Structure and Pages

#### [MODIFY] [App.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/App.tsx)
Connects to `SupabaseProvider` and retrieves auth state. Removes the mock array states, replacing them with dynamic feeds fetched via SupabaseContext.

#### [MODIFY] [Onboarding.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/components/Onboarding.tsx)
Wires registration and login forms to Supabase Auth.
- Neighbor register -> Signs up in Supabase with metadata `role: 'demandante'`.
- Commerce register -> Signs up in Supabase with metadata `role: 'ofertante'`, `nombre_negocio`, `rubro`, and `plan_tipo`.
- Custom Rubro "Otro" -> If input is manual, inserts the category to Supabase database.
- Admin Login -> Signs in and checks role.

#### [MODIFY] [DemandanteFeed.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/components/DemandanteFeed.tsx)
Replaces local memory search & filtering with Supabase client queries. Matches criteria against the Full-Text search columns. Fetches demands dynamically from the Supabase API where creation date is less than 5 days ago.

#### [MODIFY] [OfertanteDashboard.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/components/OfertanteDashboard.tsx)
Connects to Supabase.
- Syncs state with `'plan_estado'`.
- Visual Blocks: Orange warning banner for `'gracia'` plan, full screen blur overlay blocker for `'bloqueado'` plan.
- Mercado Pago simulation: Pressed button sends a real-time async call to Supabase updating `'plan_estado'` to `'activo'`, mimicking a webhook notification.

#### [MODIFY] [AdminPanel.tsx](file:///d:/Miproyecto/APPs/MicroHub-Frias/src/components/AdminPanel.tsx)
Wired to fetch all merchants, system logs, and categories from Supabase. Enables administration controls to update statuses directly in the database.

### Deployment & Config Files

#### [NEW] [netlify.toml](file:///d:/Miproyecto/APPs/MicroHub-Frias/netlify.toml)
Provides Vite SPA URL rewriting configurations for Netlify to prevent 404 router errors on manual refresh.

---

## Verification Plan

### Automated Tests
- Run `npm run lint` (`tsc --noEmit`) to verify TypeScript compilations.
- Run `npm run build` to verify the production bundle.

### Manual Verification
- Verify initial database connection logs.
- Simulate registration of a buyer and a merchant to verify rows populate in `users` and `comercios_perfiles`.
- Test searching on the feed with Full-Text Search.
- Verify that posts older than 5 days do not appear in the feed.
- Simulate payment with Mercado Pago and ensure immediate unlock of the merchant dashboard.
