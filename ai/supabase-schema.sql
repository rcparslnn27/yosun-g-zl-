-- WEB CIZIM AI initial schema. Apply only in a dedicated Supabase project.
-- This schema is not wired to the current localStorage MVP yet.
create extension if not exists pgcrypto;
create table if not exists public.webcizim_leads (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid(),
 business_name text not null,
 sector text,
 city text,
 instagram_url text,
 website_url text,
 notes text,
 stage text not null default 'Yeni' check (stage in ('Yeni','Uygun aday','Mesaj hazır','İletişim kuruldu','Yanıt verdi','Satış','Uygun değil')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create table if not exists public.webcizim_drafts (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid(),
 lead_id uuid not null references public.webcizim_leads(id) on delete cascade,
 body text not null,
 status text not null default 'Bekliyor' check (status in ('Bekliyor','Onaylandı','Reddedildi','Gönderildi')),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
alter table public.webcizim_leads enable row level security;
alter table public.webcizim_drafts enable row level security;
drop policy if exists "owner manages own leads" on public.webcizim_leads;
create policy "owner manages own leads" on public.webcizim_leads for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
drop policy if exists "owner manages own drafts" on public.webcizim_drafts;
create policy "owner manages own drafts" on public.webcizim_drafts for all to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create index if not exists webcizim_leads_owner_created_idx on public.webcizim_leads(owner_id, created_at desc);
create index if not exists webcizim_drafts_owner_status_idx on public.webcizim_drafts(owner_id, status);
