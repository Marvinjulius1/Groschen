-- Nur noch ein Name: der Nutzername. Er steht ab der Anmeldung fest.
-- Abzeichen gibt es erst nach einer Sonderaufgabe.

------------------------------------------------------------------ Namen
-- "anzeige" bleibt als freiwillige Angabe stehen, damit ältere Versionen der App weiterlaufen. Der Wert wird nicht mehr benutzt.
drop function public.konto_anlegen(text, text, jsonb, boolean, boolean, boolean, text);
create function public.konto_anlegen(name text, avatar jsonb, oeffentlich boolean, aktivitaet boolean, mindestens_16 boolean, regeln text, anzeige text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); n text := lower(btrim(coalesce(name, ''))); begin
  if mindestens_16 is not true then raise exception 'zu_jung'; end if;
  if coalesce(regeln, '') !~ '^[0-9-]{4,12}$' then raise exception 'regeln'; end if;
  if exists (select 1 from public.profiles where id = u) then return public.mein_stand(); end if;
  if n !~ '^[a-z0-9_.]{3,20}$' then raise exception 'name_form'; end if;
  if intern.name_gesperrt(n) then raise exception 'name_gesperrt'; end if;
  begin
    insert into public.profiles (id, username, display_name, avatar, is_public) values (u, n, n, intern.avatar(avatar), coalesce(oeffentlich, false));
  exception when unique_violation then raise exception 'name_vergeben'; end;
  insert into public.privacy_settings (user_id, city, achievements, activity) values (u,
    case when oeffentlich then 'alle' else 'follower' end::public.sicht, case when oeffentlich then 'alle' else 'follower' end::public.sicht,
    case when aktivitaet then 'follower' else 'niemand' end::public.sicht);
  insert into public.consents (user_id, kind, version) values (u, 'mindestens_16', regeln), (u, 'regeln', regeln);
  insert into public.learning_counts (user_id) values (u);
  return public.mein_stand();
end $$;
drop function public.profil_aendern(text, jsonb, text[]);
create function public.profil_aendern(avatar jsonb, angeheftet text[], anzeige text default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); a text[]; begin
  perform intern.bremse(u, 'profil', 60, '1 hour');
  select coalesce(array_agg(x order by i), '{}') into a from (select x, min(i) i from unnest(angeheftet) with ordinality q(x, i) where exists (select 1 from public.user_achievements where user_id = u and achievement = x) group by x order by min(i) limit 3) q;
  -- Das Zubehör bleibt, wie es ist. Dafür gibt es zubehoer_anlegen.
  update public.profiles p set pinned = a,
    avatar = intern.avatar(profil_aendern.avatar) || case when p.avatar ? 'zubehoer' then jsonb_build_object('zubehoer', p.avatar -> 'zubehoer') else '{}' end where p.id = u;
  return public.mein_stand();
end $$;
revoke execute on function public.konto_anlegen(text, jsonb, boolean, boolean, boolean, text, text), public.profil_aendern(jsonb, text[], text) from public, anon;
grant execute on function public.konto_anlegen(text, jsonb, boolean, boolean, boolean, text, text), public.profil_aendern(jsonb, text[], text) to authenticated;

-- Die alten Anzeigenamen werden nicht mehr gebraucht. So wenig Daten wie möglich.
update public.profiles set display_name = username;
revoke select (display_name) on public.profiles from authenticated;
create or replace function intern.karte(wen uuid) returns jsonb language sql stable security definer set search_path = '' as
$$ select jsonb_build_object('id', id, 'username', username, 'avatar', avatar) from public.profiles where id = wen $$;

-- Umbenennen geht nur noch, wenn wir einen Namen nach einer Meldung zurückgesetzt haben (admin_entscheiden macht daraus "gast" und 12 Zeichen).
create or replace function public.nutzername_aendern(name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); n text := lower(btrim(coalesce(name, ''))); begin
  if not exists (select 1 from public.profiles where id = u and username ~ '^gast[0-9a-f]{12}$') then raise exception 'name_fest'; end if;
  if n !~ '^[a-z0-9_.]{3,20}$' then raise exception 'name_form'; end if;
  if intern.name_gesperrt(n) then raise exception 'name_gesperrt'; end if;
  perform intern.bremse(u, 'umbenennen', 3, '30 days');
  begin update public.profiles set username = n, display_name = n where id = u; exception when unique_violation then raise exception 'name_vergeben'; end;
  return public.mein_stand();
end $$;

------------------------------------------------------------------ Abzeichen
-- Für welche Abzeichen ist die Voraussetzung erfüllt? Dieselben Regeln wie src/state/erfolge.ts, ein Test vergleicht beide.
create function intern.erfolge_bereit(u uuid) returns setof text language sql stable security definer set search_path = '' as $$
  with g as (select b.building, b.stage, l.id lektion, l.viertel from public.city_buildings b join intern.lektionen l on l.gebaeude = b.building where b.user_id = u),
  n as (select count(*) filter (where stage >= 1) eins, count(*) filter (where stage >= 3) drei from g), alle as (select count(*) n from intern.lektionen)
  select x.id from (
    select 'erster' id, n.eins >= 1 ok from n union all select 'profi', drei >= 1 from n union all select 'profi-zehn', drei >= 10 from n
    union all select 'halb', eins >= ceil(alle.n / 2.0) from n, alle union all select 'ganz', eins >= alle.n from n, alle
    union all select 'abrechnung', exists (select 1 from g where lektion = 'gehaltsabrechnung') union all select 'betrug', exists (select 1 from g where lektion = 'anlagebetrug' and stage >= 2)
    union all select 'gerettet', rescued >= 10 from public.learning_counts where user_id = u
    -- Die nächsten drei gibt es nicht mehr neu. Wer sie auf dem Gerät schon hat, behält sie beim Anlegen des Kontos.
    union all select 'rechnen', calculations >= 25 from public.learning_counts where user_id = u union all select 'macher', steps >= 5 from public.learning_counts where user_id = u
    union all select 'mythen', (select count(*) from public.coin_transactions where user_id = u and kind = 'mythos') >= 15
    union all select 'nachbar', (select count(*) from public.coin_transactions c join intern.ereignisse q on q.id = c.ref where c.user_id = u and c.kind = 'ereignis' and q.haus is not null) >= 10
    union all select 'viertel-' || v.viertel, (select count(*) from g where g.viertel = v.viertel) >= v.n from (select viertel, count(*) n from intern.lektionen group by 1) v
  ) x where x.ok
$$;
create function intern.erfolg_eintragen(u uuid, e text, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.achievements where id = e) then return; end if;
  insert into public.user_achievements (user_id, achievement) values (u, e) on conflict do nothing;
  if found and not leise then perform intern.neuigkeit(u, 'erfolg', e); end if;
end $$;
-- Eine geschaffte Sonderaufgabe. Ohne die Voraussetzung gibt es nichts, und "gerettet" und "nachbar" kommen nur von allein.
create function intern.sonderaufgabe(u uuid, e text, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if e not in ('gerettet', 'nachbar') and e in (select intern.erfolge_bereit(u)) then perform intern.erfolg_eintragen(u, e, leise); end if;
end $$;
create or replace function intern.erfolge_geben(u uuid, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform intern.erfolg_eintragen(u, e, leise) from intern.erfolge_bereit(u) e where e in ('gerettet', 'nachbar');
end $$;
revoke execute on function intern.erfolge_bereit(uuid), intern.erfolg_eintragen(uuid, text, boolean), intern.sonderaufgabe(uuid, text, boolean) from public, anon, authenticated;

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
      if found and (pro or not d.pro) and intern.deko_offen(u, d) and (select coalesce(sum(amount), 0) from public.coin_transactions where user_id = u) >= d.preis
        and not exists (select 1 from public.city_items where user_id = u and item = d.id) then
        perform intern.buche(u, -d.preis, 'deko', d.id);
        insert into public.city_items (user_id, item) values (u, d.id);
      end if;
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
  update public.learning_counts set calculations = greatest(calculations, intern.zahl(geraet, 'rechnungen', 2000)), rescued = greatest(rescued, intern.zahl(geraet, 'gerettet', 2000)) where user_id = u;
  perform intern.schritte_geben(u, intern.zahl(geraet, 'schritte', 200));
  perform intern.ereignis_geben(u, q.id) from intern.ereignisse q where coalesce(geraet -> 'ereignisse', '[]') ? q.id;
  perform intern.flamme_merken(u, geraet -> 'flamme');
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
  perform intern.sonderaufgabe(u, a.id, true) from public.achievements a where coalesce(geraet -> 'erfolge', '[]') ? a.id;
  perform intern.erfolge_geben(u, true);
  return public.mein_stand();
end $$;
