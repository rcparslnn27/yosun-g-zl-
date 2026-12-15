-- MINIK AILE — Supabase SQL Editor'de bir kez çalıştırın.
-- Authentication > Providers > Anonymous Sign-Ins seçeneğini etkinleştirin.

create extension if not exists pgcrypto;

create table if not exists public.baby_families (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6),'hex'),1,8)),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.baby_members (
  family_id uuid not null references public.baby_families(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'parent' check (role in ('parent')),
  joined_at timestamptz not null default now(),
  primary key (family_id,user_id),
  unique (user_id)
);

create table if not exists public.babies (
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null unique references public.baby_families(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  created_at timestamptz not null default now(),
  coins integer not null default 20 check (coins >= 0),
  stats jsonb not null default '{"hunger":82,"energy":78,"hygiene":85,"happiness":90,"health":100}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.baby_memories (
  id bigint generated always as identity primary key,
  family_id uuid not null references public.baby_families(id) on delete cascade,
  title text not null,
  description text not null,
  created_at timestamptz not null default now()
);

create index if not exists baby_memories_family_created_idx on public.baby_memories(family_id,created_at desc);

alter table public.baby_families enable row level security;
alter table public.baby_members enable row level security;
alter table public.babies enable row level security;
alter table public.baby_memories enable row level security;

-- SECURITY DEFINER helper avoids recursive RLS checks on baby_members.
create or replace function public.is_baby_family_member(p_family_id uuid)
returns boolean language sql stable security definer set search_path=public,auth as $
  select exists(select 1 from public.baby_members where family_id=p_family_id and user_id=auth.uid());
$;
revoke all on function public.is_baby_family_member(uuid) from public;
grant execute on function public.is_baby_family_member(uuid) to authenticated;

drop policy if exists "members can read their family" on public.baby_families;
create policy "members can read their family" on public.baby_families for select to authenticated using (public.is_baby_family_member(id));
drop policy if exists "members can read family members" on public.baby_members;
create policy "members can read family members" on public.baby_members for select to authenticated using (public.is_baby_family_member(family_id));
drop policy if exists "members can read baby" on public.babies;
create policy "members can read baby" on public.babies for select to authenticated using (public.is_baby_family_member(family_id));
drop policy if exists "members can read memories" on public.baby_memories;
create policy "members can read memories" on public.baby_memories for select to authenticated using (public.is_baby_family_member(family_id));

create or replace function public.create_baby_family(p_baby_name text)
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare v_family public.baby_families; v_baby public.babies;
begin
  if auth.uid() is null then raise exception 'Önce oturum açılmalı.'; end if;
  if exists(select 1 from public.baby_members where user_id=auth.uid()) then raise exception 'Bu cihaz zaten bir aileye bağlı.'; end if;
  if p_baby_name is null or char_length(trim(p_baby_name)) not between 1 and 24 then raise exception 'Bebek adı 1-24 karakter olmalı.'; end if;
  insert into public.baby_families(created_by) values(auth.uid()) returning * into v_family;
  insert into public.baby_members(family_id,user_id) values(v_family.id,auth.uid());
  insert into public.babies(family_id,name) values(v_family.id,trim(p_baby_name)) returning * into v_baby;
  insert into public.baby_memories(family_id,title,description) values(v_family.id,'İlk gün','Aileniz kuruldu. Birlikte nice güzel anılara!');
  return jsonb_build_object('family_id',v_family.id,'invite_code',v_family.invite_code);
end; $$;

create or replace function public.join_baby_family(p_invite_code text)
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare v_family public.baby_families;
begin
  if auth.uid() is null then raise exception 'Önce oturum açılmalı.'; end if;
  if exists(select 1 from public.baby_members where user_id=auth.uid()) then raise exception 'Bu cihaz zaten bir aileye bağlı.'; end if;
  select * into v_family from public.baby_families where invite_code=upper(trim(p_invite_code)) for update;
  if not found then raise exception 'Davet kodu bulunamadı.'; end if;
  if (select count(*) from public.baby_members where family_id=v_family.id)>=2 then raise exception 'Bu ailede iki ebeveyn zaten var.'; end if;
  insert into public.baby_members(family_id,user_id) values(v_family.id,auth.uid());
  insert into public.baby_memories(family_id,title,description) values(v_family.id,'İkinci ebeveyn katıldı','Artık bebeğinizle birlikte ilgilenebilirsiniz!');
  return jsonb_build_object('family_id',v_family.id,'joined',true);
end; $$;

create or replace function public.get_my_baby_family()
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare v_family public.baby_families; v_baby public.babies; v_count integer; v_memories jsonb;
begin
  select f.* into v_family from public.baby_families f join public.baby_members m on m.family_id=f.id where m.user_id=auth.uid() limit 1;
  if not found then return null; end if;
  select * into v_baby from public.babies where family_id=v_family.id;
  select count(*) into v_count from public.baby_members where family_id=v_family.id;
  select coalesce(jsonb_agg(jsonb_build_object('title',title,'description',description,'created_at',created_at) order by created_at desc),'[]'::jsonb)
    into v_memories from (select title,description,created_at from public.baby_memories where family_id=v_family.id order by created_at desc limit 6) q;
  return jsonb_build_object('family',jsonb_build_object('id',v_family.id,'invite_code',v_family.invite_code,'member_count',v_count),'baby',to_jsonb(v_baby),'memories',v_memories);
end; $$;

create or replace function public.apply_baby_action(p_action text)
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare v_family_id uuid; v_baby public.babies; v_stats jsonb; v_message text; v_title text; v_desc text; v_coins integer:=2;
begin
  select family_id into v_family_id from public.baby_members where user_id=auth.uid();
  if v_family_id is null then raise exception 'Önce bir aile oluşturun veya davet koduyla katılın.'; end if;
  select * into v_baby from public.babies where family_id=v_family_id for update;
  v_stats:=v_baby.stats;
  case p_action
    when 'feed' then
      v_stats:=jsonb_set(v_stats,'{hunger}',to_jsonb(least(100,(v_stats->>'hunger')::int+24)));
      v_stats:=jsonb_set(v_stats,'{happiness}',to_jsonb(least(100,(v_stats->>'happiness')::int+4)));
      v_message:='Karnı doydu, minik bir gülücük geldi! 🍼';v_title:='Mama zamanı';v_desc:='Bebeğinizin karnını doyurdunuz.';
    when 'sleep' then
      v_stats:=jsonb_set(v_stats,'{energy}',to_jsonb(least(100,(v_stats->>'energy')::int+28)));
      v_stats:=jsonb_set(v_stats,'{hunger}',to_jsonb(greatest(0,(v_stats->>'hunger')::int-5)));
      v_message:='Tatlı rüyalar minik kuş! 🌙';v_title:='Uyku vakti';v_desc:='Bebeğiniz huzurla dinlendi.';
    when 'bath' then
      v_stats:=jsonb_set(v_stats,'{hygiene}',to_jsonb(least(100,(v_stats->>'hygiene')::int+30)));
      v_stats:=jsonb_set(v_stats,'{happiness}',to_jsonb(least(100,(v_stats->>'happiness')::int+3)));
      v_message:='Mis gibi oldu! 🫧';v_title:='Banyo keyfi';v_desc:='Ilık bir banyo yaptınız.';
    when 'play' then
      v_stats:=jsonb_set(v_stats,'{happiness}',to_jsonb(least(100,(v_stats->>'happiness')::int+22)));
      v_stats:=jsonb_set(v_stats,'{energy}',to_jsonb(greatest(0,(v_stats->>'energy')::int-8)));
      v_message:='Birlikte çok eğlendiniz! 🧸';v_title:='Oyun zamanı';v_desc:='Bebeğinizle güzel vakit geçirdiniz.';
    when 'doctor' then
      v_stats:=jsonb_set(v_stats,'{health}',to_jsonb(least(100,(v_stats->>'health')::int+12)));
      v_message:='Kontrol tamamlandı. Sağlıklı büyü minik! 🌱';v_title:='Sağlık kontrolü';v_desc:='Rutin kontrolünüzü tamamladınız.';
    else raise exception 'Geçersiz bakım işlemi.';
  end case;
  update public.babies set stats=v_stats,coins=coins+v_coins,updated_at=now() where id=v_baby.id returning * into v_baby;
  insert into public.baby_memories(family_id,title,description) values(v_family_id,v_title,v_desc);
  return jsonb_build_object('baby',to_jsonb(v_baby),'message',v_message,'coins_earned',v_coins);
end; $$;

revoke all on function public.create_baby_family(text) from public;
revoke all on function public.join_baby_family(text) from public;
revoke all on function public.get_my_baby_family() from public;
revoke all on function public.apply_baby_action(text) from public;
grant execute on function public.create_baby_family(text) to authenticated;
grant execute on function public.join_baby_family(text) to authenticated;
grant execute on function public.get_my_baby_family() to authenticated;
grant execute on function public.apply_baby_action(text) to authenticated;

-- Realtime yayınını etkinleştir (Supabase projesinde supabase_realtime yayını bulunur).
do $ begin
  alter publication supabase_realtime add table public.babies;
exception when duplicate_object then null; end $;
do $ begin
  alter publication supabase_realtime add table public.baby_memories;
exception when duplicate_object then null; end $;


-- Remove a placed item without deleting it from the family's inventory.
create or replace function public.remove_baby_item(p_category text)
returns jsonb language plpgsql security definer set search_path=public,auth as $$
declare v_family uuid; v_baby public.babies; v_item jsonb;
begin
  if auth.uid() is null then raise exception 'Oturum bulunamadı.'; end if;
  if p_category not in ('toy','bed','clothes','decor') then raise exception 'Geçersiz oda bölümü.'; end if;
  select family_id into v_family from public.baby_members where user_id=auth.uid();
  if v_family is null then raise exception 'Önce aileye katılın.'; end if;
  select * into v_baby from public.babies where family_id=v_family for update;
  if not found then raise exception 'Bebek bulunamadı.'; end if;
  v_item := v_baby.room_items->p_category;
  if v_item is null then raise exception 'Bu bölüm zaten boş.'; end if;
  update public.babies set room_items=room_items-p_category,updated_at=now() where id=v_baby.id returning * into v_baby;
  return jsonb_build_object('baby',to_jsonb(v_baby),'message','Eşya envanterinizde kaldı.');
end; $$;
revoke all on function public.remove_baby_item(text) from public;
grant execute on function public.remove_baby_item(text) to authenticated;
