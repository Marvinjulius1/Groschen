-- Scheine werden selten: Es gibt sie für fertige Viertel, Abzeichen und fleißige Wochen, nicht mehr für jede Lektion.
-- Jede Bahnhofsstufe braucht zusätzlich gelernte Gebäude. Dieselbe Rechnung wie src/state/bahnhof.ts, ein Test vergleicht beide.
alter table intern.deko add column gebaeude int not null default 0 check (gebaeude >= 0);
-- Scheine aus der alten Rechnung. Wer damals gesammelt hat, behält sie.
alter table public.profiles add column note_credit int not null default 0 check (note_credit >= 0);

-- Übungstage je Woche, w ist der Montag.
create function intern.uebungswochen(u uuid) returns table (w date, n int) language sql stable security definer set search_path = '' as $$
  select date_trunc('week', ref::date)::date, count(*)::int from public.coin_transactions where user_id = u and kind = 'bonus' group by 1
$$;
create temp table alte_scheine on commit drop as select id, intern.scheine(id) n from public.profiles;
create or replace function intern.scheine(u uuid) returns int language sql stable security definer set search_path = '' as $$
  select (select note_credit from public.profiles where id = u)
    + (select coalesce(sum(case when mal >= alle then 5 else 0 end + case when voll >= alle then 10 else 0 end), 0) from (
        select count(*) alle, count(b.building) mal, count(*) filter (where b.stage >= 3) voll from intern.lektionen l
        left join public.city_buildings b on b.user_id = u and b.building = l.gebaeude group by l.viertel) v)::int
    + (select count(*) from public.user_achievements where user_id = u)::int
    + (select count(*) from intern.uebungswochen(u) where n >= 5)::int * 5
    - (select coalesce(sum(d.scheine), 0) from public.city_items i join intern.deko d on d.id = i.item where i.user_id = u)::int
$$;
create or replace function intern.bahnhof_offen(u uuid, d intern.deko) returns boolean language sql stable security definer set search_path = '' as $$
  select d.ab is null or (
    case when d.id ~ '^bahnhof-' then intern.bahnhof_stufe(u) = d.ab and (select count(*) from public.city_buildings where user_id = u) >= d.gebaeude else intern.bahnhof_stufe(u) >= d.ab end
    and (d.scheine = 0 or intern.scheine(u) >= d.scheine))
$$;
revoke execute on function intern.uebungswochen(uuid) from public, anon, authenticated;
-- Umstellung mit den neuen Preisen der Stufen, die schon jemand hat.
update public.profiles p set note_credit = greatest(0, a.n - (intern.scheine(p.id)
    + (select coalesce(sum(d.scheine), 0) from public.city_items i join intern.deko d on d.id = i.item where i.user_id = p.id)::int
    - (select coalesce(sum((array[5, 15, 40, 80, 160])[substr(i.item, 9)::int - 1]), 0) from public.city_items i where i.user_id = p.id and i.item ~ '^bahnhof-[2-6]$')::int))
  from alte_scheine a where a.id = p.id;

create or replace function public.mein_stand() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  return (select jsonb_build_object(
    'id', p.id, 'username', p.username, 'anzeige', p.display_name, 'avatar', p.avatar, 'oeffentlich', p.is_public, 'angeheftet', p.pinned, 'gesperrt', p.suspended,
    'admin', exists (select 1 from intern.admins where user_id = u),
    'sicht', (select jsonb_build_object('stadt', city, 'erfolge', achievements, 'aktivitaet', activity) from public.privacy_settings where user_id = u),
    'follower', (select count(*) from public.follows where followed = u and status = 'bestaetigt'),
    'gefolgt', (select count(*) from public.follows where follower = u and status = 'bestaetigt'),
    'anfragen', (select count(*) from public.follows where followed = u and status = 'angefragt'),
    'groschen', (select coalesce(sum(amount), 0) from public.coin_transactions where user_id = u),
    'stufen', (select coalesce(jsonb_object_agg(building, stage), '{}') from public.city_buildings where user_id = u),
    'deko', (select coalesce(jsonb_agg(item order by bought_at), '[]') from public.city_items where user_id = u),
    'erfolge', (select coalesce(jsonb_object_agg(achievement, to_char(reached_at at time zone 'Europe/Berlin', 'YYYY-MM-DD')), '{}') from public.user_achievements where user_id = u),
    'mythen', (select coalesce(jsonb_agg(ref), '[]') from public.coin_transactions where user_id = u and kind = 'mythos'),
    'ereignisse', (select coalesce(jsonb_agg(ref), '[]') from public.coin_transactions where user_id = u and kind = 'ereignis'),
    'uebung', (select to_char(max(ref::date), 'FMYYYY-FMMM-FMDD') from public.coin_transactions where user_id = u and kind = 'bonus'),
    'bahnhof', p.station, 'gutschrift', p.note_credit,
    'wochen', (select coalesce(jsonb_object_agg(to_char(w, 'FMYYYY-FMMM-FMDD'), n), '{}') from intern.uebungswochen(u)),
    'frei', (select coalesce(jsonb_agg(ref), '[]') from public.coin_transactions where user_id = u and kind = 'platz'),
    'schritte', (select count(*) from public.coin_transactions where user_id = u and kind = 'schritt'),
    'flamme', (select case when flame_last is not null then jsonb_build_object('reihe', flame_run, 'rekord', flame_best, 'tage', flame_days, 'letzter', to_char(flame_last, 'FMYYYY-FMMM-FMDD')) end from public.learning_counts where user_id = u),
    'zaehler', (select jsonb_build_object('rechnungen', calculations, 'gerettet', rescued) from public.learning_counts where user_id = u)
  ) from public.profiles p where p.id = u); -- leer, wenn noch kein Profil angelegt ist
end $$;

create or replace function public.abgleichen(ereignisse jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); e jsonb; eid uuid; art text; l intern.lektionen; d intern.deko; s int; da int; spaeter jsonb := '[]'; heute int; geuebt int; pro boolean; begin
  perform 1 from public.profiles where id = u for update; -- zwei Geräte gleichzeitig: nacheinander
  if not found then raise exception 'kein_profil'; end if;
  if jsonb_typeof(ereignisse) is distinct from 'array' or jsonb_array_length(ereignisse) > 200 then raise exception 'ungueltig'; end if;
  perform intern.bremse(u, 'abgleich', 600, '1 hour');
  pro := intern.hat_pro(u);
  select count(*) into heute from public.lesson_progress p where p.user_id = u and p.reached_at > now() - interval '1 day';
  select coalesce(sum(amount), 0) into geuebt from public.coin_transactions where user_id = u and kind = 'uebung' and created_at > now() - interval '1 day';
  for e in select * from jsonb_array_elements(ereignisse) loop
    continue when coalesce(e ->> 'id', '') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
    eid := (e ->> 'id')::uuid; art := e ->> 't';
    continue when exists (select 1 from intern.erledigt where user_id = u and event = eid);
    if art = 'geschafft' then
      select * into l from intern.lektionen where id = e ->> 'lektion';
      if found and (pro or not l.pro) then
        s := case e ->> 'modus' when 'lektion' then 1 when 'wiederholung' then 2 when 'profi' then 3 else 0 end;
        select coalesce(max(stage), 0) into da from public.lesson_progress where user_id = u and lesson = l.id;
        if s = da + 1 then
          if heute >= 60 then spaeter := spaeter || to_jsonb(eid); continue; end if; -- unmenschlich schnell: nichts verwerfen, nur vertagen
          perform intern.stufe_geben(u, l.id, s, false); heute := heute + 1;
        elsif s > da + 1 and jsonb_array_length(spaeter) > 0 then spaeter := spaeter || to_jsonb(eid); continue;
        elsif s > 0 and geuebt + 5 <= 100 then perform intern.buche(u, 5, 'uebung', eid::text); geuebt := geuebt + 5;
        end if;
      end if;
    elsif art = 'mix' then
      if geuebt + 10 <= 100 then perform intern.buche(u, 10, 'uebung', eid::text); geuebt := geuebt + 10; end if;
      perform intern.bonus_geben(u, e ->> 'bonus');
    elsif art = 'mythos' then
      if exists (select 1 from intern.mythen where id = e ->> 'ref') then perform intern.buche(u, 2, 'mythos', e ->> 'ref'); end if;
    elsif art = 'ereignis' then
      perform intern.ereignis_geben(u, e ->> 'ref');
    elsif art = 'deko' then
      select * into d from intern.deko where id = e ->> 'ref';
      if found and d.scheine > 0 then perform intern.erfolge_geben(u, false); select * into d from intern.deko where id = e ->> 'ref'; end if; -- Abzeichen von eben bringen schon Scheine
      if found and (pro or not d.pro) and intern.deko_offen(u, d) and intern.bahnhof_offen(u, d) and (select coalesce(sum(amount), 0) from public.coin_transactions where user_id = u) >= d.preis
        and not exists (select 1 from public.city_items where user_id = u and item = d.id) then
        perform intern.buche(u, -d.preis, 'deko', d.id);
        insert into public.city_items (user_id, item) values (u, d.id);
      end if;
    elsif art = 'platz' then perform intern.platz_geben(u, e ->> 'ref', false);
    elsif art = 'sonder' then perform intern.sonderaufgabe(u, e ->> 'ref', false);
    elsif art = 'schritte' then perform intern.schritte_geben(u, intern.zahl(e, 'n', 200));
    end if;
    -- Je Lektion höchstens 14 Fragen, mehr zählt nicht.
    if art in ('geschafft', 'mix') then update public.learning_counts set calculations = calculations + intern.zahl(e, 'rechnungen', 14), rescued = rescued + intern.zahl(e, 'gerettet', 14) where user_id = u; end if;
    if art in ('geschafft', 'mix') then perform intern.flamme_merken(u, e -> 'flamme'); end if;
    insert into intern.erledigt (user_id, event) values (u, eid);
  end loop;
  perform intern.erfolge_geben(u, false);
  perform intern.ziele_pruefen(u);
  delete from public.activities where user_id = u and created_at < now() - interval '60 days';
  delete from intern.erledigt where user_id = u and at < now() - interval '180 days';
  return jsonb_build_object('stand', public.mein_stand(), 'spaeter', spaeter);
end $$;

create or replace function public.uebernehmen(geraet jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); x intern.deko; y record; i int; rest int; ist_pro boolean; begin
  perform 1 from public.profiles where id = u for update;
  if not found then raise exception 'kein_profil'; end if;
  perform intern.bremse(u, 'uebernahme', 10, '30 days');
  if pg_column_size(geraet) > 40000 then raise exception 'ungueltig'; end if;
  ist_pro := intern.hat_pro(u);
  for y in select l.id, case when s.value ~ '^[0-3]$' then s.value::int else 0 end stufe from jsonb_each_text(coalesce(geraet -> 'stufen', '{}')) s join intern.lektionen l on l.gebaeude = s.key where ist_pro or not l.pro loop
    for i in 1..y.stufe loop perform intern.stufe_geben(u, y.id, i, true); end loop;
  end loop;
  perform intern.buche(u, 2, 'mythos', m.id) from intern.mythen m where coalesce(geraet -> 'mythen', '[]') ? m.id;
  update public.learning_counts set calculations = greatest(calculations, intern.zahl(geraet, 'rechnungen', 2000)), rescued = greatest(rescued, intern.zahl(geraet, 'gerettet', 2000)) where user_id = u;
  perform intern.schritte_geben(u, intern.zahl(geraet, 'schritte', 200));
  perform intern.ereignis_geben(u, q.id) from intern.ereignisse q where coalesce(geraet -> 'ereignisse', '[]') ? q.id;
  perform intern.flamme_merken(u, geraet -> 'flamme');
  -- Erst die Abzeichen, denn auch sie bringen Scheine.
  perform intern.sonderaufgabe(u, a.id, true) from public.achievements a where coalesce(geraet -> 'erfolge', '[]') ? a.id;
  perform intern.erfolge_geben(u, true);
  -- Bahnhof: nur so weit, wie die Scheine reichen. Erst die Stufen der Reihe nach, dann der Schmuck.
  for x in select d.* from intern.deko d where d.ab is not null and coalesce(geraet -> 'deko', '[]') ? d.id order by d.id !~ '^bahnhof-', d.ab, d.id loop
    if intern.bahnhof_offen(u, x) and not exists (select 1 from public.city_items c where c.user_id = u and c.item = x.id) then
      insert into public.city_items (user_id, item) values (u, x.id);
      perform intern.buche(u, -x.preis, 'deko', x.id);
    end if;
  end loop;
  perform intern.platz_geben(u, l.id, true) from intern.lektionen l where coalesce(geraet -> 'frei', '[]') ? l.id;
  -- Deko ist auf dem Gerät schon bezahlt. Der Kaufpreis wird deshalb als Übernahme gutgeschrieben und gleich wieder abgebucht.
  for x in select d.* from intern.deko d where d.ab is null and coalesce(geraet -> 'deko', '[]') ? d.id and (ist_pro or not d.pro) and not exists (select 1 from public.city_items c where c.user_id = u and c.item = d.id) loop
    insert into public.city_items (user_id, item) values (u, x.id);
    perform intern.buche(u, -x.preis, 'deko', x.id);
  end loop;
  -- Rest aus dem Üben: nur beim ersten Mal und höchstens 2.000. Danach nur noch so viel, dass der Stand nicht unter null fällt.
  select coalesce(sum(amount), 0) into rest from public.coin_transactions where user_id = u;
  if not exists (select 1 from public.coin_transactions where user_id = u and kind = 'uebernahme') then
    perform intern.buche(u, greatest(-rest, least(greatest(intern.zahl(geraet, 'groschen', 100000) - rest, 0), 2000)), 'uebernahme', 'start');
  elsif rest < 0 then perform intern.buche(u, -rest, 'uebernahme', gen_random_uuid()::text);
  end if;
  return public.mein_stand();
end $$;
