
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.phones (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  model text not null,
  price numeric default 0,
  image_url text,
  images text[] default '{}',
  processor text,
  ram text,
  storage text,
  display text,
  camera text,
  battery text,
  operating_system text,
  description text,
  created_at timestamptz default now()
);

alter table public.phones enable row level security;
alter table public.admins enable row level security;

create policy "Public can read phones"
on public.phones for select
using (true);

create policy "Admins can manage phones"
on public.phones for all
using (
  exists (
    select 1 from public.admins
    where user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.admins
    where user_id = auth.uid()
  )
);

create policy "Admins can read admin list"
on public.admins for select
to authenticated
using (user_id = auth.uid());

insert into storage.buckets (id, name, public)
values ('phone-images', 'phone-images', true)
on conflict (id) do nothing;

create policy "Public can view phone images"
on storage.objects for select
using (bucket_id = 'phone-images');

create policy "Admins can upload phone images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'phone-images'
  and exists (
    select 1 from public.admins
    where user_id = auth.uid()
  )
);

create policy "Admins can update phone images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'phone-images'
  and exists (
    select 1 from public.admins
    where user_id = auth.uid()
  )
);

create policy "Admins can delete phone images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'phone-images'
  and exists (
    select 1 from public.admins
    where user_id = auth.uid()
  )
);
