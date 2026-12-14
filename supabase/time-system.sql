-- Minik Aile: zamanla ihtiyaç azalması
-- Supabase SQL Editor'de bir kez çalıştırın.

alter table public.babies
  add column if not exists last_needs_update timestamptz not null default now();

create or replace function public.tick_baby_needs()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_family_id uuid;
  v_baby public.babies;
  v_stats jsonb;
  v_minutes integer;
  v_hunger integer;
  v_energy integer;
  v_hygiene integer;
  v_happiness integer;
  v_health integer;
begin
  select family_id into v_family_id
  from public.baby_members
  where user_id = auth.uid();

  if v_family_id is null then
    return jsonb_build_object('updated', false, 'reason', 'no_family');
  end if;

  select * into v_baby
  from public.babies
  where family_id = v_family_id
  for update;

  if not found then
    return jsonb_build_object('updated', false, 'reason', 'no_baby');
  end if;

  v_minutes := greatest(0, floor(extract(epoch from (now() - v_baby.last_needs_update)) / 60)::integer);

  -- Küçük zaman farklarını biriktir; her ihtiyaç kendi hızında azalır.
  v_hunger := floor(v_minutes / 20.0)::integer;
  v_energy := floor(v_minutes / 30.0)::integer;
  v_hygiene := floor(v_minutes / 45.0)::integer;
  v_happiness := floor(v_minutes / 60.0)::integer;

  if greatest(v_hunger, v_energy, v_hygiene, v_happiness) = 0 then
    return jsonb_build_object('updated', false);
  end if;

  v_stats := v_baby.stats;
  v_stats := jsonb_set(v_stats, '{hunger}', to_jsonb(greatest(0, (v_stats->>'hunger')::integer - v_hunger)));
  v_stats := jsonb_set(v_stats, '{energy}', to_jsonb(greatest(0, (v_stats->>'energy')::integer - v_energy)));
  v_stats := jsonb_set(v_stats, '{hygiene}', to_jsonb(greatest(0, (v_stats->>'hygiene')::integer - v_hygiene)));
  v_stats := jsonb_set(v_stats, '{happiness}', to_jsonb(greatest(0, (v_stats->>'happiness')::integer - v_happiness)));

  v_hunger := (v_stats->>'hunger')::integer;
  v_energy := (v_stats->>'energy')::integer;
  v_hygiene := (v_stats->>'hygiene')::integer;
  v_happiness := (v_stats->>'happiness')::integer;
  v_health := greatest(0, (v_stats->>'health')::integer
    - case when least(v_hunger, v_energy, v_hygiene, v_happiness) < 15 then greatest(1, floor(v_minutes / 60.0)::integer) else 0 end);
  v_stats := jsonb_set(v_stats, '{health}', to_jsonb(v_health));

  update public.babies
  set stats = v_stats,
      last_needs_update = now(),
      updated_at = now()
  where id = v_baby.id;

  return jsonb_build_object('updated', true);
end;
$$;

revoke all on function public.tick_baby_needs() from public;
grant execute on function public.tick_baby_needs() to authenticated;
