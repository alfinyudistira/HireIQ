-- Jalankan SETELAH form lamaran dengan CAPTCHA terbukti berhasil
drop policy "publik melamar" on public.applications;
revoke insert on public.applications from anon;
