-- Run this whole file once in Supabase → SQL Editor → New query → Run

create table public.receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  store text not null,
  purchase_date date not null default current_date,
  purchase_time text,
  category text not null default 'other',
  paid_by_card boolean not null default true,
  total numeric(10,2) not null default 0,
  notes text,
  photo_path text,
  fiscal_memory text,
  receipt_number text,
  created_at timestamptz not null default now()
);

create table public.receipt_items (
  id uuid primary key default gen_random_uuid(),
  receipt_id uuid not null references public.receipts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  quantity numeric(10,3) not null default 1,
  price numeric(10,2) not null default 0,
  category text not null default 'other',
  created_at timestamptz not null default now()
);

create table public.loyalty_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  brand text not null,
  name text not null,
  code text not null,
  code_type text,
  color text,
  notes text,
  created_at timestamptz not null default now()
);

create index on public.receipts (user_id, purchase_date desc);
create index on public.receipt_items (receipt_id);

grant select, insert, update, delete on public.receipts, public.receipt_items, public.loyalty_cards to authenticated;
grant all on public.receipts, public.receipt_items, public.loyalty_cards to service_role;

alter table public.receipts enable row level security;
alter table public.receipt_items enable row level security;
alter table public.loyalty_cards enable row level security;

create policy "own receipts" on public.receipts for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own items" on public.receipt_items for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own cards" on public.loyalty_cards for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

insert into storage.buckets (id, name, public) values ('receipts', 'receipts', false)
on conflict (id) do nothing;

create policy "own receipt photos read" on storage.objects for select to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own receipt photos write" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own receipt photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and (storage.foldername(name))[1] = auth.uid()::text);
alter table public.receipt_items add column discount numeric(10,2) not null default 0;
alter table public.receipts add column discount_total numeric(10,2) not null default 0;
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_emoji text not null default '🐷',
  city text,
  phone text,
  monthly_budget numeric(10,2) not null default 0,
  savings_goal numeric(10,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "own profile read" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "own profile insert" on public.profiles for insert to authenticated with check (auth.uid() = id);
create policy "own profile update" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name) values (new.id, new.raw_user_meta_data->>'full_name') on conflict do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();