-- Jalankan setelah schema.sql: foto barang (bucket privat)
alter table items add column photo_path text;
insert into storage.buckets(id,name,public) values('item-photos','item-photos',false) on conflict do nothing;
create policy ph_ins on storage.objects for insert to authenticated with check(bucket_id='item-photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy ph_sel on storage.objects for select to authenticated using(bucket_id='item-photos');
