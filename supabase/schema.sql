-- Fridge Map: run this entire file in Supabase SQL Editor.
create table if not exists public.foods (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  zone text not null,
  purchased_at date,
  registered_at date not null default current_date,
  consume_within_days integer check (consume_within_days is null or consume_within_days > 0),
  expires_at date,
  quantity integer not null default 1 check (quantity > 0),
  memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists foods_user_id_idx on public.foods(user_id);
create index if not exists foods_user_expiry_idx on public.foods(user_id, expires_at);

create table if not exists public.fridge_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  zones jsonb not null default '[
    {"id":"top","label":"상단 선반","emoji":""},
    {"id":"middle","label":"중간 선반","emoji":""},
    {"id":"bottom","label":"하단 선반","emoji":""},
    {"id":"drawer","label":"서랍","emoji":""},
    {"id":"door","label":"문 선반","emoji":""},
    {"id":"freezer","label":"냉동실","emoji":"❄️"}
  ]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.foods enable row level security;
alter table public.fridge_settings enable row level security;

drop policy if exists "Users manage own foods" on public.foods;
create policy "Users manage own foods" on public.foods
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users manage own fridge settings" on public.fridge_settings;
create policy "Users manage own fridge settings" on public.fridge_settings
  for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

grant select, insert, update, delete on public.foods to authenticated;
grant select, insert, update, delete on public.fridge_settings to authenticated;
