-- Bizim Hikayemiz: shared real-time 3D couple world.
create table if not exists public.couple_world_rooms (
 id uuid primary key default gen_random_uuid(), room_code text not null unique,
 host_id uuid not null, guest_id uuid, host_name text not null, guest_name text,
 host_x double precision not null default 0, host_z double precision not null default 1,
 guest_x double precision not null default 1, guest_z double precision not null default 1,
 world_state jsonb not null default '{"hearts":0,"garden":0,"home_level":1,"last_action":"Dünyanız kuruldu ♡"}'::jsonb,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 constraint couple_room_code_format check (room_code ~ '^[A-Z0-9]{6}$')
);
create index if not exists couple_world_rooms_updated_idx on public.couple_world_rooms(updated_at desc);
alter table public.couple_world_rooms enable row level security;
revoke all on public.couple_world_rooms from anon,authenticated;
grant select on public.couple_world_rooms to anon,authenticated;
drop policy if exists "couple world room lookup" on public.couple_world_rooms;
create policy "couple world room lookup" on public.couple_world_rooms for select to anon,authenticated using (true);

create or replace function public.create_couple_world(p_name text,p_player_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_code text; v_row public.couple_world_rooms;
begin
 if p_player_id is null or length(trim(coalesce(p_name,''))) not between 1 and 18 then raise exception 'Adını 1-18 karakter arasında yaz.'; end if;
 loop v_code:=upper(substr(encode(gen_random_bytes(8),'hex'),1,6)); exit when not exists(select 1 from public.couple_world_rooms where room_code=v_code); end loop;
 insert into public.couple_world_rooms(room_code,host_id,host_name) values(v_code,p_player_id,trim(p_name)) returning * into v_row;
 return to_jsonb(v_row);
end; $$;
create or replace function public.join_couple_world(p_code text,p_name text,p_player_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row public.couple_world_rooms;
begin
 if p_player_id is null or length(trim(coalesce(p_name,''))) not between 1 and 18 then raise exception 'Adını 1-18 karakter arasında yaz.'; end if;
 select * into v_row from public.couple_world_rooms where room_code=upper(trim(p_code)) for update;
 if not found then raise exception 'Oda bulunamadı. Kodu kontrol edin.'; end if;
 if v_row.guest_id is not null and v_row.guest_id<>p_player_id then raise exception 'Bu oda zaten dolu.'; end if;
 if v_row.host_id=p_player_id then raise exception 'Oda sahibi kendi odasına tekrar katılamaz.'; end if;
 update public.couple_world_rooms set guest_id=p_player_id,guest_name=trim(p_name),updated_at=now() where id=v_row.id returning * into v_row;
 return to_jsonb(v_row);
end; $$;
create or replace function public.move_couple_player(p_code text,p_player_id uuid,p_x double precision,p_z double precision)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row public.couple_world_rooms;
begin
 if p_x is null or p_z is null or abs(p_x)>12 or abs(p_z)>12 then raise exception 'Geçersiz konum.'; end if;
 select * into v_row from public.couple_world_rooms where room_code=upper(trim(p_code)) for update;
 if not found or (v_row.host_id<>p_player_id and v_row.guest_id is distinct from p_player_id) then raise exception 'Bu dünyaya erişiminiz yok.'; end if;
 if v_row.host_id=p_player_id then update public.couple_world_rooms set host_x=p_x,host_z=p_z,updated_at=now() where id=v_row.id returning * into v_row;
 else update public.couple_world_rooms set guest_x=p_x,guest_z=p_z,updated_at=now() where id=v_row.id returning * into v_row; end if;
 return jsonb_build_object('host_x',v_row.host_x,'host_z',v_row.host_z,'guest_x',v_row.guest_x,'guest_z',v_row.guest_z);
end; $$;
create or replace function public.couple_world_action(p_code text,p_player_id uuid,p_action text)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare v_row public.couple_world_rooms; v_state jsonb;
begin
 select * into v_row from public.couple_world_rooms where room_code=upper(trim(p_code)) for update;
 if not found or (v_row.host_id<>p_player_id and v_row.guest_id is distinct from p_player_id) then raise exception 'Bu dünyaya erişiminiz yok.'; end if;
 v_state:=v_row.world_state;
 if p_action='heart' then
  v_state:=jsonb_set(v_state,'{hearts}',to_jsonb(coalesce((v_state->>'hearts')::int,0)+1));
  v_state:=jsonb_set(v_state,'{last_action}',to_jsonb(v_row.host_name||' ve '||coalesce(v_row.guest_name,'partnerin')||' dünyalarına sevgi kattı ♡'));
 elsif p_action='garden' then
  if coalesce((v_state->>'hearts')::int,0)<5 then raise exception 'Bahçeyi büyütmek için 5 kalp gerekli.'; end if;
  v_state:=jsonb_set(v_state,'{hearts}',to_jsonb((v_state->>'hearts')::int-5));
  v_state:=jsonb_set(v_state,'{garden}',to_jsonb(coalesce((v_state->>'garden')::int,0)+1));
  v_state:=jsonb_set(v_state,'{last_action}',to_jsonb('Birlikte bahçenize yeni bir çiçek diktiniz 🌷'));
 elsif p_action='home' then
  if coalesce((v_state->>'hearts')::int,0)<10 then raise exception 'Evi geliştirmek için 10 kalp gerekli.'; end if;
  v_state:=jsonb_set(v_state,'{hearts}',to_jsonb((v_state->>'hearts')::int-10));
  v_state:=jsonb_set(v_state,'{home_level}',to_jsonb(coalesce((v_state->>'home_level')::int,1)+1));
  v_state:=jsonb_set(v_state,'{last_action}',to_jsonb('Evinizin seviyesini birlikte yükselttiniz 🏡'));
 else raise exception 'Geçersiz işlem.'; end if;
 update public.couple_world_rooms set world_state=v_state,updated_at=now() where id=v_row.id returning * into v_row;
 return to_jsonb(v_row);
end; $$;
revoke all on function public.create_couple_world(text,uuid) from public;
revoke all on function public.join_couple_world(text,text,uuid) from public;
revoke all on function public.move_couple_player(text,uuid,double precision,double precision) from public;
revoke all on function public.couple_world_action(text,uuid,text) from public;
grant execute on function public.create_couple_world(text,uuid) to anon,authenticated;
grant execute on function public.join_couple_world(text,text,uuid) to anon,authenticated;
grant execute on function public.move_couple_player(text,uuid,double precision,double precision) to anon,authenticated;
grant execute on function public.couple_world_action(text,uuid,text) to anon,authenticated;
do $$ begin alter publication supabase_realtime add table public.couple_world_rooms; exception when duplicate_object then null; end $$;
