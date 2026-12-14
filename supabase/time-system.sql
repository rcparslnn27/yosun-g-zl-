-- Minik Aile: zamanla ihtiyaç azalması
-- Supabase SQL Editor'de bir kez çalıştırın.

alter table public.babies
  add column if not exists last_hunger_decay_at timestamptz not null default now(),
  add column if not exists last_energy_decay_at timestamptz not null default now(),
  add column if not exists last_hygiene_decay_at timestamptz not null default now(),
  add column if not exists last_happiness_decay_at timestamptz not null default now(),
  add column if not exists last_health_decay_at timestamptz not null default now();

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
  v_hunger_steps integer;
  v_energy_steps integer;
  v_hygiene_steps integer;
  v_happiness_steps integer;
  v_health_steps integer := 0;
  v_hunger integer;
  v_energy integer;
  v_hygiene integer;
  v_happiness integer;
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

  v_hunger_steps := floor(extract(epoch from (now() - v_baby.last_hunger_decay_at)) / 1200)::integer;
  v_energy_steps := floor(extract(epoch from (now() - v_baby.last_energy_decay_at)) / 1800)::integer;
  v_hygiene_steps := floor(extract(epoch from (now() - v_baby.last_hygiene_decay_at)) / 2700)::integer;
  v_happiness_steps := floor(extract(epoch from (now() - v_baby.last_happiness_decay_at)) / 3600)::integer;

  v_stats := v_baby.stats;
  v_stats := jsonb_set(v_stats, '{hunger}', to_jsonb(greatest(0, (v_stats->>'hunger')::integer - v_hunger_steps)));
  v_stats := jsonb_set(v_stats, '{energy}', to_jsonb(greatest(0, (v_stats->>'energy')::integer - v_energy_steps)));
  v_stats := jsonb_set(v_stats, '{hygiene}', to_jsonb(greatest(0, (v_stats->>'hygiene')::integer - v_hygiene_steps)));
  v_stats := jsonb_set(v_stats, '{happiness}', to_jsonb(greatest(0, (v_stats->>'happiness')::integer - v_happiness_steps)));

  v_hunger := (v_stats->>'hunger')::integer;
  v_energy := (v_stats->>'energy')::integer;
  v_hygiene := (v_stats->>'hygiene')::integer;
  v_happiness := (v_stats->>'happiness')::integer;

  if least(v_hunger, v_energy, v_hygiene, v_happiness) < 15 then
    v_health_steps := floor(extract(epoch from (now() - v_baby.last_health_decay_at)) / 3600)::integer;
    v_stats := jsonb_set(v_stats, '{health}', to_jsonb(greatest(0, (v_stats->>'health')::integer - v_health_steps)));
  end if;

  if v_hunger_steps + v_energy_steps + v_hygiene_steps + v_happiness_steps + v_health_steps = 0 then
    return jsonb_build_object('updated', false);
  end if;

  update public.babies
  set stats = v_stats,
      last_hunger_decay_at = last_hunger_decay_at + make_interval(mins => v_hunger_steps * 20),
      last_energy_decay_at = last_energy_decay_at + make_interval(mins => v_energy_steps * 30),
      last_hygiene_decay_at = last_hygiene_decay_at + make_interval(mins => v_hygiene_steps * 45),
      last_happiness_decay_at = last_happiness_decay_at + make_interval(mins => v_happiness_steps * 60),
      last_health_decay_at = case
        when v_health_steps > 0 then last_health_decay_at + make_interval(hours => v_health_steps)
        else last_health_decay_at
      end,
      updated_at = now()
  where id = v_baby.id;

  return jsonb_build_object('updated', true);
end;
$$;

revoke all on function public.tick_baby_needs() from public;
grant execute on function public.tick_baby_needs() to authenticated;
