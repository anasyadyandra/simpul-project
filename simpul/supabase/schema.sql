-- Jalankan di Supabase SQL Editor
create table profiles(id uuid primary key references auth.users on delete cascade, full_name text, role text not null default 'visitor' check(role in('visitor','organizer','staff')), hide_contact bool default true, notify_match bool default true, language text default 'id');
create table events(id uuid primary key default gen_random_uuid(), slug text unique not null, name text not null, venue text, city text, starts_on date, ends_on date, description text, info_desk text, rundown jsonb default '[]', announcements jsonb default '[]', map_pins jsonb default '[]');
create table event_codes(event_id uuid primary key references events on delete cascade, code text unique not null);
create table event_staff(event_id uuid references events on delete cascade, user_id uuid references auth.users on delete cascade, primary key(event_id,user_id));
create table event_members(event_id uuid references events on delete cascade, user_id uuid default auth.uid() references auth.users on delete cascade, joined_at timestamptz default now(), primary key(event_id,user_id));
create table items(id uuid primary key default gen_random_uuid(), event_id uuid not null references events on delete cascade, reporter_id uuid not null default auth.uid() references auth.users, type text not null check(type in('lost','found')), title text not null, category text, color text, brand text, zone text, description text, storage_location text, status text not null default 'reported' check(status in('reported','potential_match','claim_submitted','confirming','verified','completed')), created_at timestamptz default now());
create table item_secrets(item_id uuid primary key references items on delete cascade, hidden_detail text);
create table claims(id uuid primary key default gen_random_uuid(), event_id uuid not null references events, item_id uuid not null references items on delete cascade, claimant_id uuid not null default auth.uid() references auth.users, message text, pickup_at timestamptz, status text not null default 'submitted' check(status in('submitted','confirming','verified','completed','rejected')), pickup_code text, code_expires_at timestamptz, created_at timestamptz default now());
create unique index on claims(item_id,claimant_id) where status in('submitted','confirming','verified');
create table messages(id bigserial primary key, claim_id uuid not null references claims on delete cascade, sender_id uuid default auth.uid(), body text not null check(length(body)<=1000), system bool default false, created_at timestamptz default now());

create function is_member(e uuid) returns bool language sql security definer stable set search_path=public as $$select exists(select 1 from event_members where event_id=e and user_id=auth.uid())$$;
create function is_admin(e uuid) returns bool language sql security definer stable set search_path=public as $$select exists(select 1 from event_staff where event_id=e and user_id=auth.uid())$$;
create function is_party(c uuid) returns bool language sql security definer stable set search_path=public as $$select exists(select 1 from claims c join items i on i.id=c.item_id where c.id=$1 and (c.claimant_id=auth.uid() or i.reporter_id=auth.uid() or is_admin(c.event_id)))$$;
create function handle_new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id,full_name) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',split_part(new.email,'@',1)));return new;end$$;
create trigger on_signup after insert on auth.users for each row execute function handle_new_user();

alter table profiles enable row level security; alter table events enable row level security; alter table event_codes enable row level security; alter table event_staff enable row level security; alter table event_members enable row level security; alter table items enable row level security; alter table item_secrets enable row level security; alter table claims enable row level security; alter table messages enable row level security;
create policy p_prof_r on profiles for select using(id=auth.uid()); create policy p_prof_u on profiles for update using(id=auth.uid()) with check(id=auth.uid() and role=(select role from profiles where id=auth.uid()));
create policy p_ev_r on events for select using(true);  -- Lapis 1: publik
create policy p_code_r on event_codes for select using(is_admin(event_id));
create policy p_staff_r on event_staff for select using(user_id=auth.uid());
create policy p_mem_r on event_members for select using(user_id=auth.uid());
create policy p_it_r on items for select using(is_member(event_id) or reporter_id=auth.uid());  -- Lapis 2: komunitas
create policy p_it_i on items for insert with check(reporter_id=auth.uid() and is_member(event_id));
create policy p_sec_r on item_secrets for select using(exists(select 1 from items i where i.id=item_id and (i.reporter_id=auth.uid() or is_admin(i.event_id))));
create policy p_sec_i on item_secrets for insert with check(exists(select 1 from items i where i.id=item_id and i.reporter_id=auth.uid()));
create policy p_cl_r on claims for select using(is_party(id));
create policy p_msg_r on messages for select using(is_party(claim_id));
create policy p_msg_i on messages for insert with check(sender_id=auth.uid() and system=false and is_party(claim_id));

create function join_event(p_code text) returns text language plpgsql security definer set search_path=public as $$
declare e uuid; s text; begin
 select event_id into e from event_codes where code=upper(trim(p_code));
 if e is null then raise exception 'Kode acara tidak valid'; end if;
 insert into event_members(event_id,user_id) values(e,auth.uid()) on conflict do nothing;
 select slug into s from events where id=e; return s; end$$;
create function submit_claim(p_item uuid,p_message text,p_pickup timestamptz) returns uuid language plpgsql security definer set search_path=public as $$
declare i items; c uuid; begin
 select * into i from items where id=p_item and type='found';
 if i.id is null or not is_member(i.event_id) or i.reporter_id=auth.uid() or i.status in('verified','completed') then raise exception 'Klaim tidak dapat diajukan'; end if;
 insert into claims(event_id,item_id,claimant_id,message,pickup_at) values(i.event_id,i.id,auth.uid(),p_message,p_pickup) returning id into c;
 update items set status='claim_submitted' where id=i.id;
 insert into messages(claim_id,sender_id,body,system) values(c,null,'Klaim diajukan. Penemu akan mengonfirmasi detail barang lewat chat.',true);
 return c; end$$;
create function approve_claim(p_claim uuid) returns text language plpgsql security definer set search_path=public as $$
declare c claims; i items; code text; begin
 select * into c from claims where id=p_claim; select * into i from items where id=c.item_id;
 if c.id is null or not (i.reporter_id=auth.uid() or is_admin(c.event_id)) or c.status not in('submitted','confirming') then raise exception 'Tidak diizinkan'; end if;
 loop code:=lpad(floor(random()*10000)::int::text,4,'0'); exit when not exists(select 1 from claims where event_id=c.event_id and pickup_code=code and status='verified'); end loop;
 update claims set status='rejected' where item_id=c.item_id and id<>c.id and status in('submitted','confirming');
 update claims set status='verified',pickup_code=code,code_expires_at=now()+interval '72 hours' where id=c.id;
 update items set status='verified' where id=c.item_id;
 insert into messages(claim_id,sender_id,body,system) values(c.id,null,'Klaim disetujui. Kode Pengambilan diterbitkan (berlaku 72 jam).',true);
 return code; end$$;
create function complete_handover(p_event uuid,p_code text) returns uuid language plpgsql security definer set search_path=public as $$
declare cid uuid; iid uuid; begin
 select c.id,c.item_id into cid,iid from claims c join items i on i.id=c.item_id where c.event_id=p_event and c.pickup_code=trim(p_code) and c.status='verified' and c.code_expires_at>now() and (is_admin(p_event) or i.reporter_id=auth.uid());
 if cid is null then raise exception 'Kode tidak valid, kedaluwarsa, atau sudah dipakai'; end if;
 update claims set status='completed' where id=cid; update items set status='completed' where id=iid;
 insert into messages(claim_id,sender_id,body,system) values(cid,null,'Barang sudah diserahterimakan. Terima kasih sudah menjaga komunitas ini!',true); return cid; end$$;
create function admin_force_complete(p_claim uuid) returns void language plpgsql security definer set search_path=public as $$
declare c claims; begin select * into c from claims where id=p_claim;
 if c.id is null or not is_admin(c.event_id) or c.status<>'verified' then raise exception 'Tidak diizinkan'; end if;
 update claims set status='completed' where id=c.id; update items set status='completed' where id=c.item_id;
 insert into messages(claim_id,sender_id,body,system) values(c.id,null,'Petugas mengonfirmasi serah terima barang.',true); end$$;
create function on_msg() returns trigger language plpgsql security definer set search_path=public as $$begin
 if not new.system then update claims set status='confirming' where id=new.claim_id and status='submitted' and new.sender_id=(select reporter_id from items where id=item_id);
  update items set status='confirming' where status='claim_submitted' and id=(select item_id from claims where id=new.claim_id and status='confirming'); end if; return new; end$$;
create trigger t_msg after insert on messages for each row execute function on_msg();
alter publication supabase_realtime add table messages, claims;

-- Seed acara (kode gabung: SOUND26). Jadikan akun staf: insert into event_staff select id,(select id from events where slug='soundrenaline-bandung') ... lihat README
with e as(insert into events(slug,name,venue,city,starts_on,ends_on,description,info_desk,rundown,announcements,map_pins) values('soundrenaline-bandung','Soundrenaline Bandung','Laswi Heritage','Bandung','2026-11-20','2026-11-22','Festival musik lintas genre.','Meja Informasi Gerbang 1, buka 09.00–23.00',
 '[{"time":"13.00","act":"The Adams","stage":"Main Stage"},{"time":"16.00","act":"Themilo","stage":"Stage 2"}]','[{"time":"Hari ini","text":"Dilarang membawa tas > 30x20cm."}]',
 '[{"type":"stage","label":"Main Stage"},{"type":"posko","label":"Posko L&F (Gerbang 1)"},{"type":"toilet","label":"Toilet"},{"type":"medis","label":"Medis"},{"type":"food","label":"Food Court"},{"type":"musala","label":"Musala"},{"type":"parkir","label":"Parkir"}]') returning id)
insert into event_codes select id,'SOUND26' from e;
