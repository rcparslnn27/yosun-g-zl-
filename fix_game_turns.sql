-- Supabase Dashboard > SQL Editor > New query > Run
-- Run this script once. It installs the atomic turn handler used by app.js.

create or replace function public.submit_game_action(
  p_room_code text,
  p_player_id text,
  p_choice integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_state jsonb;
  v_players jsonb;
  v_answers jsonb;
  v_guesses jsonb;
  v_scores jsonb;
  v_turn integer;
  v_guesser integer;
  v_index integer;
  v_phase text;
  v_status text;
begin
  if p_choice is null or p_choice < 0 or p_choice > 3 then
    raise exception 'Geçersiz cevap seçimi.';
  end if;

  select state into v_state
  from public.game_rooms
  where room_code = p_room_code
  for update;

  if v_state is null then
    raise exception 'Oyun odası bulunamadı.';
  end if;

  v_status := v_state->>'status';
  if v_status <> 'playing' then
    raise exception 'Oyun şu anda cevap kabul etmiyor.';
  end if;

  v_players := v_state->'players';
  v_turn := coalesce((v_state->>'turn')::integer, 0);
  v_index := coalesce((v_state->>'index')::integer, 0);
  v_phase := v_state->>'phase';
  v_answers := coalesce(v_state->'answers', '[null,null]'::jsonb);
  v_guesses := coalesce(v_state->'guesses', '[null,null]'::jsonb);
  v_scores := coalesce(v_state->'scores', '[0,0]'::jsonb);

  if jsonb_array_length(v_players) <> 2 or v_turn not in (0,1) then
    raise exception 'Oyun oyuncu/sıra bilgisi hatalı.';
  end if;

  if v_phase = 'owner' then
    if (v_players->v_turn->>'id') <> p_player_id then
      raise exception 'Şu anda cevap verme sırası sende değil.';
    end if;
    if v_answers->v_turn <> 'null'::jsonb then
      raise exception 'Bu sorunun cevabı zaten kaydedilmiş.';
    end if;

    v_answers := jsonb_set(v_answers, array[v_turn::text], to_jsonb(p_choice), true);
    v_state := jsonb_set(v_state, '{answers}', v_answers, true);
    v_state := jsonb_set(v_state, '{phase}', to_jsonb('guess'::text), true);

  elsif v_phase = 'guess' then
    v_guesser := 1 - v_turn;
    if (v_players->v_guesser->>'id') <> p_player_id then
      raise exception 'Şu anda tahmin sırası sende değil.';
    end if;
    if v_guesses->v_guesser <> 'null'::jsonb then
      raise exception 'Tahmin zaten kaydedilmiş.';
    end if;

    v_guesses := jsonb_set(v_guesses, array[v_guesser::text], to_jsonb(p_choice), true);
    if p_choice = (v_answers->>v_turn)::integer then
      v_scores := jsonb_set(
        v_scores,
        array[v_guesser::text],
        to_jsonb(coalesce((v_scores->>v_guesser)::integer, 0) + 1),
        true
      );
    end if;

    v_index := v_index + 1;
    v_turn := 1 - v_turn;
    v_state := jsonb_set(v_state, '{index}', to_jsonb(v_index), true);
    v_state := jsonb_set(v_state, '{turn}', to_jsonb(v_turn), true);
    v_state := jsonb_set(v_state, '{phase}', to_jsonb('owner'::text), true);
    v_state := jsonb_set(v_state, '{answers}', '[null,null]'::jsonb, true);
    v_state := jsonb_set(v_state, '{guesses}', '[null,null]'::jsonb, true);
    v_state := jsonb_set(v_state, '{scores}', v_scores, true);

    if v_index >= 15 then
      v_state := jsonb_set(v_state, '{status}', to_jsonb('finished'::text), true);
    end if;
  else
    raise exception 'Bilinmeyen oyun aşaması.';
  end if;

  v_state := jsonb_set(
    v_state,
    '{revision}',
    to_jsonb(coalesce((v_state->>'revision')::integer, 0) + 1),
    true
  );

  update public.game_rooms
  set state = v_state
  where room_code = p_room_code;

  return v_state;
end;
$$;

grant execute on function public.submit_game_action(text, text, integer) to anon, authenticated;
