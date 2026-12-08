-- Khadma DZ: run in Supabase SQL Editor
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '',
 phone text not null default '',
 wilaya text not null default '',
 commune text not null default '',
 created_at timestamptz not null default now()
);
create table if not exists public.services (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 title text not null,
 category text not null,
 wilaya text not null,
 commune text not null,
 phone text not null,
 experience integer not null default 0 check (experience between 0 and 60),
 description text not null,
 image_url text,
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists services_public_search_idx on public.services(status,wilaya,category);
create index if not exists services_owner_idx on public.services(user_id,created_at desc);
alter table public.profiles enable row level security;
alter table public.services enable row level security;

drop policy if exists "Profiles are viewable by owner" on public.profiles;
create policy "Profiles are viewable by owner" on public.profiles for select to authenticated using(auth.uid()=id);
drop policy if exists "Users can create own profile" on public.profiles;
create policy "Users can create own profile" on public.profiles for insert to authenticated with check(auth.uid()=id);
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using(auth.uid()=id) with check(auth.uid()=id);

drop policy if exists "Anyone can view approved services" on public.services;
create policy "Anyone can view approved services" on public.services for select to anon,authenticated using(status='approved' or auth.uid()=user_id);
drop policy if exists "Users can create own services" on public.services;
create policy "Users can create own services" on public.services for insert to authenticated with check(auth.uid()=user_id and status='pending');
drop policy if exists "Users can update own pending or rejected services" on public.services;
create policy "Users can update own pending or rejected services" on public.services for update to authenticated using(auth.uid()=user_id and status in ('pending','rejected')) with check(auth.uid()=user_id and status in ('pending','rejected'));
drop policy if exists "Users can delete own services" on public.services;
create policy "Users can delete own services" on public.services for delete to authenticated using(auth.uid()=user_id);

insert into storage.buckets(id,name,public) values('provider-photos','provider-photos',true)
on conflict(id) do update set public=true;
drop policy if exists "Provider photos are publicly viewable" on storage.objects;
create policy "Provider photos are publicly viewable" on storage.objects for select to anon,authenticated using(bucket_id='provider-photos');
drop policy if exists "Users upload photos to own folder" on storage.objects;
create policy "Users upload photos to own folder" on storage.objects for insert to authenticated with check(bucket_id='provider-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users update photos in own folder" on storage.objects;
create policy "Users update photos in own folder" on storage.objects for update to authenticated using(bucket_id='provider-photos' and (storage.foldername(name))[1]=auth.uid()::text) with check(bucket_id='provider-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Users delete photos in own folder" on storage.objects;
create policy "Users delete photos in own folder" on storage.objects for delete to authenticated using(bucket_id='provider-photos' and (storage.foldername(name))[1]=auth.uid()::text);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=''
as $$
begin
 insert into public.profiles(id,full_name,phone,wilaya,commune)
 values(new.id,
 coalesce(new.raw_user_meta_data->>'full_name',''),
 coalesce(new.raw_user_meta_data->>'phone',''),
 coalesce(new.raw_user_meta_data->>'wilaya',''),
 coalesce(new.raw_user_meta_data->>'commune',''))
 on conflict(id) do nothing;
 return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
