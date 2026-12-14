-- Minik Aile: kalıcı gelişim dönüm noktaları
-- Supabase SQL Editor'de bir kez çalıştırın.

create table if not exists public.baby_growth_milestones (
  id bigint generated always as identity primary key,
  baby_id uuid not null references public.babies(id) on delete cascade,
  milestone_key text not null,
  reached_at timestamptz not null default now(),
  unique (baby_id, milestone_key)
);

alter table public.baby_growth_milestones enable row level security;

create or replace function public.record_baby_growth_milestones()
returns integer
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_family_id uuid;
  v_baby public.babies;
  v_days integer;
  v_added integer := 0;
  v_item record;
begin
  select family_id into v_family_id
  from public.baby_members
  where user_id = auth.uid();

  if v_family_id is null then
    return 0;
  end if;

  select * into v_baby
  from public.babies
  where family_id = v_family_id;

  if not found then
    return 0;
  end if;

  v_days := greatest(0, floor(extract(epoch from (now() - v_baby.created_at)) / 86400)::integer);

  for v_item in
    select * from (values
      ('day_30', 30, 'İlk ay tamamlandı!', 'Bebeğiniz 30 günlük oldu. İlk ayınız nice güzel anılara! 🎀'),
      ('day_180', 180, 'Yarım yaş kutlaması', 'Bebeğiniz 6 aylık oldu. Birlikte kocaman bir yol katettiniz! 🌷'),
      ('day_365', 365, 'Bir yaşında!', 'Bebeğinizin ilk doğum günü! Minik aileniz için unutulmaz bir gün. 🎂'),
      ('day_1095', 1095, 'Üç yaşında!', 'Üç koca yıl geçti. Bebeğiniz büyümeye devam ediyor! 🎈'),
      ('day_2190', 2190, 'Altı yaşında!', 'Yeni bir büyüme dönemi başladı. Nice keşiflere! ⭐')
    ) as milestones(milestone_key, day_number, title, description)
    where v_days >= day_number
    order by day_number
  loop
    insert into public.baby_growth_milestones(baby_id, milestone_key)
    values (v_baby.id, v_item.milestone_key)
    on conflict (baby_id, milestone_key) do nothing;

    if found then
      insert into public.baby_memories(family_id, title, description)
      values (v_family_id, v_item.title, v_item.description);
      v_added := v_added + 1;
    end if;
  end loop;

  return v_added;
end;
$$;

revoke all on function public.record_baby_growth_milestones() from public;
grant execute on function public.record_baby_growth_milestones() to authenticated;
