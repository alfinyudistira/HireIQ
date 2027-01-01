create table public.jobs (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text not null default '' check (char_length(description) <= 3000),
  open boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs on delete cascade,
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 200 and email like '%_@_%'),
  cv_url text not null check (char_length(cv_url) <= 500 and cv_url like 'https://%'),
  consent boolean not null check (consent),
  created_at timestamptz not null default now(),
  unique (job_id, email)
);
alter table public.jobs enable row level security;
alter table public.applications enable row level security;

create policy "publik lihat yang dibuka" on public.jobs for select to anon, authenticated using (open);
create policy "tim kelola lowongan" on public.jobs for all to authenticated using (public.is_member()) with check (public.is_member());
create policy "publik melamar" on public.applications for insert to anon, authenticated
  with check (exists (select 1 from public.jobs j where j.id = job_id and j.open));
create policy "tim baca lamaran" on public.applications for select to authenticated using (public.is_member());
create policy "tim hapus lamaran" on public.applications for delete to authenticated using (public.is_member());

grant select on public.jobs to anon;
grant insert on public.applications to anon;
grant select, insert, update, delete on public.jobs, public.applications, public.candidates to authenticated;
