-- Groschen: die einzigen Wege, auf denen die App etwas ändern kann.
-- Jede Funktion prüft selbst, wer anfragt. Fehler sind kurze Kennungen, die Texte dazu stehen in src/konto/dienst.ts.

create function intern.ich() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'nicht_angemeldet'; end if;
  return u;
end $$;
-- Für alles rund um andere Menschen: Profil nötig, nicht gesperrt.
create function intern.mitglied() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.ich(); s boolean; begin
  select suspended into s from public.profiles where id = u;
  if s is null then raise exception 'kein_profil'; end if;
  if s then raise exception 'gesperrt'; end if;
  return u;
end $$;
create function intern.bremse(u uuid, was text, hoechstens int, zeit interval) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(u::text || was, 0));
  delete from intern.bremsspur where user_id = u and kind = was and at < now() - zeit;
  if (select count(*) from intern.bremsspur where user_id = u and kind = was) >= hoechstens then raise exception 'zu_schnell'; end if;
  insert into intern.bremsspur (user_id, kind) values (u, was);
end $$;
create function intern.schalter(k text) returns jsonb language sql stable security definer set search_path = '' as $$ select value from public.app_config where key = k $$;
create function intern.hat_pro(u uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select coalesce(intern.schalter('pro_offen') = 'true'::jsonb, false) or exists (select 1 from public.entitlements where user_id = u and pro_until > now()) $$;

------------------------------------------------------------------ Namen
-- Macht aus "Gr0sch3n_Supp0rt" wieder "groschensuport", damit Tricks auffallen.
create function intern.glatt(t text, eins text) returns text language sql immutable set search_path = '' as $$
  select regexp_replace(regexp_replace(translate(replace(replace(replace(replace(lower(t), 'ä', 'ae'), 'ö', 'oe'), 'ü', 'ue'), 'ß', 'ss'), '01345789@$!|', 'o' || eins || 'eastbgasi' || eins), '[^a-z]', '', 'g'), '(.)\1+', '\1', 'g')
$$;
create function intern.name_gesperrt(t text) returns boolean language sql stable security definer set search_path = '' as $$
  -- "badminton" enthält zufällig ein Sperrwort und ist erlaubt.
  select exists (select 1 from intern.sperrwoerter w, (select replace(lower(t), 'badminton', '') n) x where position(intern.glatt(w.wort, 'i') in intern.glatt(x.n, 'i')) > 0 or position(intern.glatt(w.wort, 'l') in intern.glatt(x.n, 'l')) > 0)
$$;
create function intern.anzeigename(t text) returns text language plpgsql stable security definer set search_path = '' as $$
declare n text := btrim(regexp_replace(coalesce(t, ''), '\s+', ' ', 'g')); begin
  if char_length(n) not between 1 and 24 or n !~ '^[[:alnum:]äöüÄÖÜßéèáàçñ .''-]+$' then raise exception 'name_form'; end if;
  if intern.name_gesperrt(n) then raise exception 'name_gesperrt'; end if;
  return n;
end $$;
create function intern.avatar(a jsonb) returns jsonb language plpgsql immutable set search_path = '' as $$
begin
  if not coalesce(a ->> 'farbe' in ('gelb', 'gruen', 'blau', 'koralle', 'rosa') and a ->> 'gesicht' in ('neutral', 'froh', 'frech', 'denkt', 'zwinkert')
    and a ->> 'hut' in ('ohne', 'kappe', 'muetze', 'kopfhoerer', 'blume', 'brille', 'helm') and a ->> 'grund' in ('gelb', 'gruen', 'blau', 'koralle', 'rosa'), false) then raise exception 'avatar'; end if;
  return jsonb_build_object('farbe', a ->> 'farbe', 'gesicht', a ->> 'gesicht', 'hut', a ->> 'hut', 'grund', a ->> 'grund');
end $$;

create function public.name_pruefen(name text) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); n text := lower(btrim(coalesce(name, ''))); begin
  perform intern.bremse(u, 'name', 60, '1 hour');
  if n !~ '^[a-z0-9_.]{3,20}$' then return 'form'; end if;
  if intern.name_gesperrt(n) then return 'gesperrt'; end if;
  if exists (select 1 from public.profiles where username = n and id <> u) then return 'vergeben'; end if;
  return 'frei';
end $$;

------------------------------------------------------------------ Konto
create function public.konto_anlegen(name text, anzeige text, avatar jsonb, oeffentlich boolean, aktivitaet boolean, mindestens_16 boolean, regeln text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); n text := lower(btrim(coalesce(name, ''))); begin
  if mindestens_16 is not true then raise exception 'zu_jung'; end if;
  if coalesce(regeln, '') !~ '^[0-9-]{4,12}$' then raise exception 'regeln'; end if;
  if exists (select 1 from public.profiles where id = u) then return public.mein_stand(); end if;
  if n !~ '^[a-z0-9_.]{3,20}$' then raise exception 'name_form'; end if;
  if intern.name_gesperrt(n) then raise exception 'name_gesperrt'; end if;
  begin
    insert into public.profiles (id, username, display_name, avatar, is_public) values (u, n, intern.anzeigename(anzeige), intern.avatar(avatar), coalesce(oeffentlich, false));
  exception when unique_violation then raise exception 'name_vergeben'; end;
  insert into public.privacy_settings (user_id, city, achievements, activity) values (u,
    case when oeffentlich then 'alle' else 'follower' end::public.sicht, case when oeffentlich then 'alle' else 'follower' end::public.sicht,
    case when aktivitaet then 'follower' else 'niemand' end::public.sicht);
  insert into public.consents (user_id, kind, version) values (u, 'mindestens_16', regeln), (u, 'regeln', regeln);
  insert into public.learning_counts (user_id) values (u);
  return public.mein_stand();
end $$;

create function public.mein_stand() returns jsonb language plpgsql stable security definer set search_path = '' as $$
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
    'zaehler', (select jsonb_build_object('rechnungen', calculations, 'gerettet', rescued) from public.learning_counts where user_id = u)
  ) from public.profiles p where p.id = u); -- leer, wenn noch kein Profil angelegt ist
end $$;

create function public.profil_aendern(anzeige text, avatar jsonb, angeheftet text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); a text[]; begin
  perform intern.bremse(u, 'profil', 60, '1 hour');
  select coalesce(array_agg(x order by i), '{}') into a from (select x, min(i) i from unnest(angeheftet) with ordinality q(x, i) where exists (select 1 from public.user_achievements where user_id = u and achievement = x) group by x order by min(i) limit 3) q;
  update public.profiles set display_name = intern.anzeigename(anzeige), avatar = intern.avatar(profil_aendern.avatar), pinned = a where id = u;
  return public.mein_stand();
end $$;
create function public.nutzername_aendern(name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); n text := lower(btrim(coalesce(name, ''))); begin
  if n !~ '^[a-z0-9_.]{3,20}$' then raise exception 'name_form'; end if;
  if intern.name_gesperrt(n) then raise exception 'name_gesperrt'; end if;
  perform intern.bremse(u, 'umbenennen', 3, '30 days');
  begin update public.profiles set username = n where id = u; exception when unique_violation then raise exception 'name_vergeben'; end;
  return public.mein_stand();
end $$;
create function public.sichtbarkeit_aendern(oeffentlich boolean, stadt public.sicht, erfolge public.sicht, aktivitaet public.sicht) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  update public.profiles set is_public = oeffentlich where id = u;
  update public.privacy_settings set city = stadt, achievements = erfolge, activity = aktivitaet where user_id = u;
  if aktivitaet = 'niemand' then delete from public.activities where user_id = u; end if; -- Ausschalten räumt auch Altes weg
  return public.mein_stand();
end $$;
create function public.konto_loeschen() returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin delete from auth.users where id = u; end $$;

create function public.meine_daten() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  perform intern.bremse(u, 'export', 10, '1 day');
  return jsonb_build_object('erstellt', now(), 'email', (select email from auth.users where id = u), 'anmeldungen', (select jsonb_agg(provider) from auth.identities where user_id = u),
    'profil', (select to_jsonb(p) from public.profiles p where id = u), 'sichtbarkeit', (select to_jsonb(p) from public.privacy_settings p where user_id = u),
    'zustimmungen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.consents p where user_id = u), 'pro', (select to_jsonb(p) - 'user_id' from public.entitlements p where user_id = u),
    'lektionen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.lesson_progress p where user_id = u), 'gebaeude', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.city_buildings p where user_id = u),
    'deko', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.city_items p where user_id = u), 'zaehler', (select to_jsonb(p) - 'user_id' from public.learning_counts p where user_id = u),
    'groschen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.coin_transactions p where user_id = u), 'erfolge', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.user_achievements p where user_id = u),
    'ich_folge', (select jsonb_agg(jsonb_build_object('name', p.username, 'status', f.status, 'seit', f.created_at)) from public.follows f join public.profiles p on p.id = f.followed where f.follower = u),
    'mir_folgen', (select jsonb_agg(jsonb_build_object('name', p.username, 'status', f.status, 'seit', f.created_at)) from public.follows f join public.profiles p on p.id = f.follower where f.followed = u),
    'blockiert', (select jsonb_agg(p.username) from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = u),
    'meldungen_von_mir', (select jsonb_agg(jsonb_build_object('grund', reason, 'am', created_at)) from public.reports where reporter = u),
    'neuigkeiten', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.activities p where user_id = u), 'reaktionen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.reactions p where user_id = u),
    'gemeinsame_ziele', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.goal_members p where user_id = u));
end $$;

------------------------------------------------------------------ Belohnungen. Dieselben Regeln wie src/state/regeln.ts und erfolge.ts, ein Test vergleicht beide.
create function intern.buche(u uuid, betrag int, art text, bezug text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  insert into public.coin_transactions (user_id, amount, kind, ref) values (u, betrag, art, bezug) on conflict do nothing;
  return found;
end $$;
create function intern.neuigkeit(u uuid, art text, bezug text) returns void language sql security definer set search_path = '' as $$
  insert into public.activities (user_id, kind, ref) select u, art, bezug from public.privacy_settings where user_id = u and activity <> 'niemand' on conflict do nothing
$$;
create function intern.stufe_geben(u uuid, l text, s int, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
declare g text; begin
  select gebaeude into g from intern.lektionen where id = l;
  insert into public.lesson_progress (user_id, lesson, stage) values (u, l, s) on conflict do nothing;
  if not found then return; end if;
  insert into public.city_buildings (user_id, building, stage) values (u, g, s) on conflict (user_id, building) do update set stage = greatest(public.city_buildings.stage, excluded.stage);
  perform intern.buche(u, (array[40, 25, 35])[s], 'stufe', l || ':' || s);
  if not leise and s in (1, 3) then perform intern.neuigkeit(u, case s when 1 then 'gebaut' else 'fertig' end, g); end if;
end $$;
create function intern.erfolge_geben(u uuid, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
declare e text; begin
  for e in
    with g as (select b.building, b.stage, l.id lektion, l.viertel from public.city_buildings b join intern.lektionen l on l.gebaeude = b.building where b.user_id = u),
    n as (select count(*) filter (where stage >= 1) eins, count(*) filter (where stage >= 3) drei from g), c as (select * from public.learning_counts where user_id = u), alle as (select count(*) n from intern.lektionen)
    select x.id from (
      select 'erster' id, n.eins >= 1 ok from n union all select 'profi', drei >= 1 from n union all select 'profi-zehn', drei >= 10 from n
      union all select 'halb', eins >= ceil(alle.n / 2.0) from n, alle union all select 'ganz', eins >= alle.n from n, alle
      union all select 'abrechnung', exists (select 1 from g where lektion = 'gehaltsabrechnung') union all select 'betrug', exists (select 1 from g where lektion = 'anlagebetrug' and stage >= 2)
      union all select 'gerettet', rescued >= 10 from c union all select 'rechnen', calculations >= 25 from c union all select 'macher', steps >= 5 from c
      union all select 'mythen', (select count(*) from public.coin_transactions where user_id = u and kind = 'mythos') >= 15
      union all select 'viertel-' || v.viertel, (select count(*) from g where g.viertel = v.viertel) >= v.n from (select viertel, count(*) n from intern.lektionen group by 1) v
    ) x where x.ok and exists (select 1 from public.achievements a where a.id = x.id) and not exists (select 1 from public.user_achievements a where a.user_id = u and a.achievement = x.id)
  loop
    insert into public.user_achievements (user_id, achievement) values (u, e) on conflict do nothing;
    if not leise then perform intern.neuigkeit(u, 'erfolg', e); end if;
  end loop;
end $$;
create function intern.zahl(e jsonb, k text, hoechstens int) returns int language sql immutable set search_path = '' as
$$ select case when e ->> k ~ '^[0-9]{1,6}$' then least((e ->> k)::int, hoechstens) else 0 end $$;

create function intern.ziele_pruefen(u uuid) returns void language plpgsql security definer set search_path = '' as $$
declare z record; begin
  for z in select g.id, g.target from public.goals g join public.goal_members m on m.goal = g.id where m.user_id = u and m.joined_at is not null and g.reached_at is null for update of g loop
    if (select count(*) from public.goal_members m join public.lesson_progress p on p.user_id = m.user_id and p.reached_at >= m.joined_at where m.goal = z.id and m.joined_at is not null) >= z.target then
      update public.goals set reached_at = now() where id = z.id;
      perform intern.buche(m.user_id, 20, 'ziel', z.id::text) from public.goal_members m where m.goal = z.id and m.joined_at is not null;
    end if;
  end loop;
end $$;

-- Gleicht offline Gelerntes ab. Jedes Ereignis hat eine eigene Kennung und zählt höchstens einmal.
-- Antwort: der neue Stand und die Kennungen, die später noch einmal kommen sollen.
create function public.abgleichen(ereignisse jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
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
    elsif art = 'mythos' then
      if exists (select 1 from intern.mythen where id = e ->> 'ref') then perform intern.buche(u, 2, 'mythos', e ->> 'ref'); end if;
    elsif art = 'deko' then
      select * into d from intern.deko where id = e ->> 'ref';
      if found and (pro or not d.pro) and (select coalesce(sum(amount), 0) from public.coin_transactions where user_id = u) >= d.preis
        and not exists (select 1 from public.city_items where user_id = u and item = d.id) then
        perform intern.buche(u, -d.preis, 'deko', d.id);
        insert into public.city_items (user_id, item) values (u, d.id);
      end if;
    elsif art = 'schritte' then update public.learning_counts set steps = greatest(steps, intern.zahl(e, 'n', 200)) where user_id = u;
    end if;
    -- Je Lektion höchstens 14 Fragen, mehr zählt nicht.
    if art in ('geschafft', 'mix') then update public.learning_counts set calculations = calculations + intern.zahl(e, 'rechnungen', 14), rescued = rescued + intern.zahl(e, 'gerettet', 14) where user_id = u; end if;
    insert into intern.erledigt (user_id, event) values (u, eid);
  end loop;
  perform intern.erfolge_geben(u, false);
  perform intern.ziele_pruefen(u);
  delete from public.activities where user_id = u and created_at < now() - interval '60 days';
  delete from intern.erledigt where user_id = u and at < now() - interval '180 days';
  return jsonb_build_object('stand', public.mein_stand(), 'spaeter', spaeter);
end $$;

-- Übernimmt, was vor dem Konto auf dem Gerät entstanden ist. Mehrfach aufrufen schadet nicht.
create function public.uebernehmen(geraet jsonb) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); x record; i int; rest int; ist_pro boolean; begin
  perform 1 from public.profiles where id = u for update;
  if not found then raise exception 'kein_profil'; end if;
  perform intern.bremse(u, 'uebernahme', 10, '30 days');
  if pg_column_size(geraet) > 40000 then raise exception 'ungueltig'; end if;
  ist_pro := intern.hat_pro(u);
  for x in select l.id, case when s.value ~ '^[0-3]$' then s.value::int else 0 end stufe from jsonb_each_text(coalesce(geraet -> 'stufen', '{}')) s join intern.lektionen l on l.gebaeude = s.key where ist_pro or not l.pro loop
    for i in 1..x.stufe loop perform intern.stufe_geben(u, x.id, i, true); end loop;
  end loop;
  perform intern.buche(u, 2, 'mythos', m.id) from intern.mythen m where coalesce(geraet -> 'mythen', '[]') ? m.id;
  update public.learning_counts set calculations = greatest(calculations, intern.zahl(geraet, 'rechnungen', 2000)), rescued = greatest(rescued, intern.zahl(geraet, 'gerettet', 2000)), steps = greatest(steps, intern.zahl(geraet, 'schritte', 200)) where user_id = u;
  -- Deko ist auf dem Gerät schon bezahlt. Der Kaufpreis wird deshalb als Übernahme gutgeschrieben und gleich wieder abgebucht.
  for x in select d.* from intern.deko d where coalesce(geraet -> 'deko', '[]') ? d.id and (ist_pro or not d.pro) and not exists (select 1 from public.city_items c where c.user_id = u and c.item = d.id) loop
    insert into public.city_items (user_id, item) values (u, x.id);
    perform intern.buche(u, -x.preis, 'deko', x.id);
  end loop;
  -- Rest aus dem Üben: nur beim ersten Mal und höchstens 2.000. Danach nur noch so viel, dass der Stand nicht unter null fällt.
  select coalesce(sum(amount), 0) into rest from public.coin_transactions where user_id = u;
  if not exists (select 1 from public.coin_transactions where user_id = u and kind = 'uebernahme') then
    perform intern.buche(u, greatest(-rest, least(greatest(intern.zahl(geraet, 'groschen', 100000) - rest, 0), 2000)), 'uebernahme', 'start');
  elsif rest < 0 then perform intern.buche(u, -rest, 'uebernahme', gen_random_uuid()::text);
  end if;
  perform intern.erfolge_geben(u, true);
  return public.mein_stand();
end $$;

------------------------------------------------------------------ Andere Menschen
create function intern.karte(wen uuid) returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('id', id, 'username', username, 'avatar', avatar) || case when intern.darf_sehen(id, 'profil') then jsonb_build_object('anzeige', display_name) else '{}' end from public.profiles where id = wen $$;

-- Ein Profil ansehen, nur mit genauem Nutzernamen. Leer heißt: gibt es nicht oder nicht für dich. Beides sieht gleich aus.
create function public.profil(name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); p public.profiles; begin
  select * into p from public.profiles where username = lower(btrim(coalesce(name, '')));
  if p.id is null or (p.id <> u and not intern.folgt(u, p.id)) then perform intern.bremse(u, 'suche', 30, '1 hour'); end if;
  if p.id is null or (p.suspended and p.id <> u) or intern.blockiert(u, p.id) then return null; end if;
  return intern.karte(p.id) || jsonb_build_object('privat', not p.is_public, 'ich', p.id = u,
    'beziehung', coalesce((select status::text from public.follows where follower = u and followed = p.id), 'keine'),
    'folgt_mir', coalesce((select status::text from public.follows where follower = p.id and followed = u), 'keine'))
  || case when intern.darf_sehen(p.id, 'profil') then jsonb_build_object('follower', (select count(*) from public.follows where followed = p.id and status = 'bestaetigt'), 'gefolgt', (select count(*) from public.follows where follower = p.id and status = 'bestaetigt')) else '{}' end
  || case when intern.darf_sehen(p.id, 'stadt') then jsonb_build_object('stufen', (select coalesce(jsonb_object_agg(building, stage), '{}') from public.city_buildings where user_id = p.id), 'deko', (select coalesce(jsonb_agg(item), '[]') from public.city_items where user_id = p.id)) else '{}' end
  || case when intern.darf_sehen(p.id, 'erfolge') then jsonb_build_object('angeheftet', p.pinned, 'erfolge', (select coalesce(jsonb_agg(achievement order by reached_at), '[]') from public.user_achievements where user_id = p.id)) else '{}' end;
end $$;

create function public.folgen(wem uuid) returns text language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); p public.profiles; s public.folge_status; begin
  select * into p from public.profiles where id = wem;
  if p.id is null or p.id = u or p.suspended or intern.blockiert(u, wem) then raise exception 'nicht_gefunden'; end if;
  select status into s from public.follows where follower = u and followed = wem;
  if found then return s::text; end if;
  if exists (select 1 from intern.abgelehnt where follower = u and followed = wem and at > now() - interval '30 days') then raise exception 'spaeter_wieder'; end if;
  perform intern.bremse(u, 'folgen', 30, '1 day');
  s := case when p.is_public then 'bestaetigt' else 'angefragt' end;
  insert into public.follows (follower, followed, status) values (u, wem, s) on conflict do nothing;
  return s::text;
end $$;
create function public.anfrage_beantworten(wer uuid, ja boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  if ja then update public.follows set status = 'bestaetigt' where follower = wer and followed = u and status = 'angefragt';
  else
    delete from public.follows where follower = wer and followed = u and status = 'angefragt';
    if found then insert into intern.abgelehnt values (wer, u) on conflict (follower, followed) do update set at = now(); end if;
  end if;
end $$;
create function public.entfolgen(wem uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin delete from public.follows where follower = u and followed = wem; end $$;
create function public.follower_entfernen(wer uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  delete from public.follows where follower = wer and followed = u;
  if found then insert into intern.abgelehnt values (wer, u) on conflict (follower, followed) do update set at = now(); end if;
end $$;
create function public.blockieren(wen uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  if wen = u or not exists (select 1 from public.profiles where id = wen) then raise exception 'nicht_gefunden'; end if;
  insert into public.blocks (blocker, blocked) values (u, wen) on conflict do nothing;
  delete from public.follows where (follower = u and followed = wen) or (follower = wen and followed = u);
  delete from public.reactions r using public.activities a where a.id = r.activity and ((r.user_id = u and a.user_id = wen) or (r.user_id = wen and a.user_id = u));
  delete from public.goal_members m using public.goals g where g.id = m.goal and ((g.owner = u and m.user_id = wen) or (g.owner = wen and m.user_id = u));
end $$;
create function public.entblocken(wen uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin delete from public.blocks where blocker = u and blocked = wen; end $$;
create function public.melden(wen uuid, grund public.meldegrund) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  if wen = u or not exists (select 1 from public.profiles where id = wen) then raise exception 'nicht_gefunden'; end if;
  perform intern.bremse(u, 'melden', 10, '1 day');
  insert into public.reports (reporter, reported, reason) values (u, wen, grund) on conflict do nothing;
end $$;
create function public.reagieren(auf bigint, wie public.reaktion) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); a public.activities; begin
  select * into a from public.activities where id = auf;
  if a.id is null or a.user_id = u or not intern.folgt(u, a.user_id) or not intern.darf_sehen(a.user_id, 'aktivitaet') then raise exception 'nicht_gefunden'; end if;
  if wie is null then delete from public.reactions where activity = auf and user_id = u; return; end if;
  perform intern.bremse(u, 'reagieren', 200, '1 day');
  insert into public.reactions (activity, user_id, kind) values (auf, u, wie) on conflict (activity, user_id) do update set kind = excluded.kind, created_at = now();
end $$;

-- Alles für den Bahnhof in einer Antwort.
create function public.bahnhof() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  return jsonb_build_object(
    'anfragen', (select coalesce(jsonb_agg(intern.karte(follower) order by created_at desc), '[]') from public.follows where followed = u and status = 'angefragt'),
    'ich_folge', (select coalesce(jsonb_agg(intern.karte(followed) || jsonb_build_object('status', f.status) order by f.created_at desc), '[]') from public.follows f join public.profiles p on p.id = f.followed where follower = u and not p.suspended),
    'follower', (select coalesce(jsonb_agg(intern.karte(follower) order by f.created_at desc), '[]') from public.follows f join public.profiles p on p.id = f.follower where followed = u and status = 'bestaetigt' and not p.suspended),
    'blockiert', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'avatar', p.avatar) order by b.created_at desc), '[]') from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = u),
    'neuigkeiten', (select coalesce(jsonb_agg(x.j order by x.id desc), '[]') from (
      select a.id, jsonb_build_object('id', a.id, 'von', intern.karte(a.user_id), 'art', a.kind, 'ref', a.ref, 'am', a.created_at, 'meine', (select kind from public.reactions where activity = a.id and user_id = u)) j
      from public.activities a join public.follows f on f.followed = a.user_id and f.follower = u and f.status = 'bestaetigt'
      where a.created_at > now() - interval '60 days' and intern.darf_sehen(a.user_id, 'aktivitaet') order by a.id desc limit 20) x),
    'reaktionen', (select coalesce(jsonb_agg(x.j order by x.am desc), '[]') from (
      select r.created_at am, jsonb_build_object('von', intern.karte(r.user_id), 'wie', r.kind, 'art', a.kind, 'ref', a.ref) j
      from public.reactions r join public.activities a on a.id = r.activity join public.profiles p on p.id = r.user_id where a.user_id = u and not p.suspended and not intern.blockiert(u, r.user_id) order by r.created_at desc limit 10) x),
    'ziele', (select coalesce(jsonb_agg(x.j order by x.am desc), '[]') from (
      select g.created_at am, jsonb_build_object('id', g.id, 'von', intern.karte(g.owner), 'meins', g.owner = u, 'dabei', m.joined_at is not null, 'ziel', g.target, 'erreicht', g.reached_at is not null,
        'geschafft', least(g.target, (select count(*) from public.goal_members q join public.lesson_progress l on l.user_id = q.user_id and l.reached_at >= q.joined_at where q.goal = g.id and q.joined_at is not null)),
        'leute', (select coalesce(jsonb_agg(intern.karte(q.user_id)), '[]') from public.goal_members q join public.profiles p on p.id = q.user_id where q.goal = g.id and q.joined_at is not null and not p.suspended and not intern.blockiert(u, q.user_id))) j
      from public.goal_members m join public.goals g on g.id = m.goal where m.user_id = u order by g.created_at desc limit 10) x));
end $$;

------------------------------------------------------------------ Gemeinsame Ziele: zusammen einen Park bauen
create function public.ziel_starten(mit uuid[]) returns uuid language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); z uuid; begin
  if exists (select 1 from public.goals where owner = u and reached_at is null) then raise exception 'ziel_laeuft'; end if;
  if coalesce(cardinality(mit), 0) not between 1 and 4 then raise exception 'ungueltig'; end if;
  -- Einladen kann man nur Leute, die einem selbst folgen.
  if exists (select 1 from unnest(mit) x where not intern.folgt(x, u)) then raise exception 'nicht_gefunden'; end if;
  perform intern.bremse(u, 'ziel', 5, '1 day');
  insert into public.goals (owner) values (u) returning id into z;
  insert into public.goal_members (goal, user_id, joined_at) values (z, u, now());
  insert into public.goal_members (goal, user_id) select distinct z, x from unnest(mit) x;
  return z;
end $$;
create function public.ziel_antworten(ziel uuid, ja boolean) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  if ja then update public.goal_members set joined_at = now() where goal = ziel and user_id = u and joined_at is null;
  elsif exists (select 1 from public.goals where id = ziel and owner = u) then delete from public.goals where id = ziel;
  else delete from public.goal_members where goal = ziel and user_id = u; end if;
end $$;

------------------------------------------------------------------ Meldungen bearbeiten: nur mit Eintrag in intern.admins und zweitem Faktor
create function intern.admin() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  if not exists (select 1 from intern.admins where user_id = u) then raise exception 'verboten'; end if;
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' then raise exception 'zweiter_faktor'; end if;
  return u;
end $$;
create function public.admin_meldungen() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  perform intern.admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', r.id, 'grund', r.reason, 'am', r.created_at, 'username', p.username, 'anzeige', p.display_name, 'avatar', p.avatar, 'gesperrt', p.suspended,
    'offen', (select count(*) from public.reports where reported = p.id and decided_at is null)) order by r.created_at), '[]')
    from (select * from public.reports where decided_at is null order by created_at limit 100) r join public.profiles p on p.id = r.reported);
end $$;
-- Entscheidet alle offenen Meldungen zu dieser Person auf einmal.
create function public.admin_entscheiden(meldung bigint, wie text) returns void language plpgsql security definer set search_path = '' as $$
declare wen uuid; begin
  perform intern.admin();
  if wie is null or wie not in ('abgelehnt', 'name_zurueckgesetzt', 'gesperrt') then raise exception 'ungueltig'; end if;
  select reported into wen from public.reports where id = meldung and decided_at is null;
  if wen is null then return; end if;
  if wie = 'name_zurueckgesetzt' then update public.profiles set username = 'gast' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 12), display_name = 'Gast' where id = wen;
  elsif wie = 'gesperrt' then update public.profiles set suspended = true where id = wen; end if;
  update public.reports set decided_at = now(), decision = wie where reported = wen and decided_at is null;
end $$;

------------------------------------------------------------------ Freigaben: nur öffentliche Funktionen, nur für Angemeldete
revoke execute on all functions in schema public from public, anon;
revoke execute on all functions in schema intern from public, anon, authenticated;
grant execute on function intern.darf_sehen(uuid, text) to authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p where p.pronamespace = 'public'::regnamespace loop execute 'grant execute on function ' || f || ' to authenticated'; end loop;
end $$;
-- Profile: Angeheftetes und Sperren gehören nicht in die direkte Abfrage.
revoke select on public.profiles from authenticated;
grant select (id, username, display_name, avatar, is_public, created_at) on public.profiles to authenticated;

insert into intern.sperrwoerter (wort, art) values
  ('groschen', 'offiziell'), ('support', 'offiziell'), ('admin', 'offiziell'), ('moderator', 'offiziell'), ('offiziell', 'offiziell'), ('official', 'offiziell'), ('kundenservice', 'offiziell'), ('hilfeteam', 'offiziell'), ('sicherheitsteam', 'offiziell'),
  ('sparkasse', 'offiziell'), ('volksbank', 'offiziell'), ('commerzbank', 'offiziell'), ('deutschebank', 'offiziell'), ('postbank', 'offiziell'), ('raiffeisen', 'offiziell'), ('bundesbank', 'offiziell'), ('traderepublic', 'offiziell'), ('paypal', 'offiziell'), ('klarna', 'offiziell'), ('schufa', 'offiziell'), ('bafin', 'offiziell'), ('finanzamt', 'offiziell'), ('polizei', 'offiziell'),
  ('hitler', 'beleidigung'), ('nazi', 'beleidigung'), ('siegheil', 'beleidigung'), ('holocaust', 'beleidigung'), ('arschloch', 'beleidigung'), ('hurensohn', 'beleidigung'), ('fotze', 'beleidigung'), ('wichser', 'beleidigung'), ('schlampe', 'beleidigung'), ('missgeburt', 'beleidigung'), ('schwuchtel', 'beleidigung'), ('kanake', 'beleidigung'), ('nigger', 'beleidigung'), ('neger', 'beleidigung'), ('vergewaltig', 'beleidigung'), ('spasti', 'beleidigung'), ('ficken', 'beleidigung'), ('fucker', 'beleidigung'), ('bitch', 'beleidigung'), ('porno', 'beleidigung'), ('paedo', 'beleidigung'), ('scheisse', 'beleidigung');
