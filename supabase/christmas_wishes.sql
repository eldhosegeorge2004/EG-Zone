-- Christmas Wish Tree schema for Supabase
-- Run this in your Supabase SQL Editor to enable persistent cloud storage.

create table if not exists public.christmas_wishes (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  sender_name text not null default 'Anonymous',
  is_anonymous boolean not null default false,
  recipient_name text,
  message text not null,
  tag text not null default 'Holiday Wish',
  color text not null check (color in ('crimson', 'forest', 'gold', 'icy', 'pearl')),
  style text not null check (style in ('glossy', 'matte')),
  pos_x double precision not null,
  pos_y double precision not null,
  unlock_at timestamptz not null,
  recovery_hint text,
  view_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_christmas_wishes_slug on public.christmas_wishes (slug);
create index if not exists idx_christmas_wishes_created_at on public.christmas_wishes (created_at desc);

create table if not exists public.christmas_wish_replies (
  id uuid primary key default gen_random_uuid(),
  wish_id uuid not null references public.christmas_wishes(id) on delete cascade,
  sender_name text not null default 'A Friend',
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_christmas_wish_replies_wish_id on public.christmas_wish_replies (wish_id, created_at asc);

-- Enable Row Level Security
alter table public.christmas_wishes enable row level security;
alter table public.christmas_wish_replies enable row level security;

-- Public read/insert policies (server API enforces time-lock redaction before returning messages)
create policy "Allow public read wishes" on public.christmas_wishes
  for select using (true);

create policy "Allow public insert wishes" on public.christmas_wishes
  for insert with check (true);

create policy "Allow public update view_count" on public.christmas_wishes
  for update using (true);

create policy "Allow public read replies" on public.christmas_wish_replies
  for select using (true);

create policy "Allow public insert replies" on public.christmas_wish_replies
  for insert with check (true);
