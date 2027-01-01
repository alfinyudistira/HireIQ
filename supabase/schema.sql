-- Jalankan sekali di Supabase > SQL Editor
create table public.team_members (email text primary key);
alter table public.team_members enable row level security; -- tanpa policy: tidak bisa diakses dari browser

create function public.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members where lower(email) = lower(auth.jwt() ->> 'email'))
$$;

create table public.candidates (
  id text primary key,
  name text not null check (char_length(name) between 2 and 120),
  role text not null check (char_length(role) <= 120),
  score numeric not null check (score between 0 and 5),
  source text not null,
  stage text not null,
  since bigint not null
);
alter table public.candidates enable row level security;
create policy "hanya tim" on public.candidates for all to authenticated
  using (public.is_member()) with check (public.is_member());

-- GANTI dengan email kamu (tambah baris untuk anggota tim)
insert into public.team_members (email) values ('alvinyoalvin44@gmail.com');
