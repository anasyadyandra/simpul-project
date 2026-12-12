# SIMPUL — Next.js + Supabase
1. Buat proyek Supabase → SQL Editor → jalankan `supabase/schema.sql` (tabel, RLS, RPC, realtime, seed acara; kode gabung demo: **SOUND26**).
1b. Jalankan juga `supabase/patch_2.sql` (foto). QR acara = URL `https://DOMAIN/join/KODE`.
1c. Opsional: jalankan `supabase/patch_3.sql` (acara & laporan contoh; daftar akun demo@simpul.id dulu).
2. `cp .env.example .env.local`, isi URL & anon key (Project Settings → API). Authentication → matikan "Confirm email" untuk demo cepat.
3. `npm install && npm run dev`. Daftar 2 akun (pemilik & penemu) di dua browser untuk uji chat real-time.
4. Jadikan akun petugas (SQL): `insert into event_staff select (select id from events where slug='soundrenaline-bandung'), id from auth.users where email='petugas@contoh.id'; update profiles set role='staff' where id=(select id from auth.users where email='petugas@contoh.id');`
5. Deploy: push ke GitHub → Vercel Import → isi 2 env var yang sama → Deploy. Tambahkan URL Vercel di Supabase Auth → URL Configuration.
