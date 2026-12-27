-- Nachbarn, Flamme, Outfits und Seltenes.
-- haus: Das Ereignis ist ein Kapitel eines Nachbarn. Es gilt nur, wenn dieses Gebäude steht, und bringt 10 statt 5 Groschen.
alter table intern.ereignisse add column haus text;
create function intern.ereignis_geben(u uuid, r text) returns void language plpgsql security definer set search_path = '' as $$
declare q intern.ereignisse; begin
  select * into q from intern.ereignisse where id = r;
  if not found or (q.haus is not null and not exists (select 1 from public.city_buildings where user_id = u and building = q.haus and stage >= 1)) then return; end if;
  perform intern.buche(u, case when q.haus is null then 5 else 10 end, 'ereignis', q.id);
end $$;

-- Die Flamme zählt nur für einen selbst: keine Groschen, kein Abzeichen, nie auf dem Profil. Deshalb darf das Handy sie melden.
alter table public.learning_counts add column flame_run int not null default 0, add column flame_best int not null default 0, add column flame_days int not null default 0, add column flame_last date;
create function intern.flamme_merken(u uuid, f jsonb) returns void language plpgsql security definer set search_path = '' as $$
declare t date; n int := intern.zahl(f, 'reihe', 5000); begin
  if coalesce(f ->> 'letzter', '') !~ '^20[0-9]{2}-[0-9]{1,2}-[0-9]{1,2}$' or n < 1 then return; end if;
  begin t := (f ->> 'letzter')::date; exception when others then return; end;
  if t > current_date + 1 then return; end if; -- Ein Tag Spielraum für andere Zeitzonen.
  update public.learning_counts set
    flame_run = case when flame_last is null or t > flame_last then n when t = flame_last then greatest(flame_run, n) else flame_run end,
    flame_best = greatest(flame_best, n, intern.zahl(f, 'rekord', 5000)), flame_days = greatest(flame_days, n, intern.zahl(f, 'tage', 20000)),
    flame_last = greatest(flame_last, t)
  where user_id = u;
end $$;

-- Outfits und Seltenes gehören zu keinem Viertel und sind immer offen.
create or replace function intern.deko_offen(u uuid, d intern.deko) returns boolean language sql stable security definer set search_path = '' as $$
  select d.viertel is null or exists (select 1 from intern.lektionen l join public.city_buildings b on b.building = l.gebaeude
    where b.user_id = u and b.stage >= 1 and l.viertel = d.viertel and (d.haus is null or l.gebaeude = d.haus))
$$;
revoke execute on function intern.ereignis_geben(uuid, text), intern.flamme_merken(uuid, jsonb), intern.deko_offen(uuid, intern.deko) from public, anon, authenticated;

create or replace function intern.erfolge_geben(u uuid, leise boolean) returns void language plpgsql security definer set search_path = '' as $$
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
      union all select 'nachbar', (select count(*) from public.coin_transactions c join intern.ereignisse q on q.id = c.ref where c.user_id = u and c.kind = 'ereignis' and q.haus is not null) >= 10
      union all select 'viertel-' || v.viertel, (select count(*) from g where g.viertel = v.viertel) >= v.n from (select viertel, count(*) n from intern.lektionen group by 1) v
    ) x where x.ok and exists (select 1 from public.achievements a where a.id = x.id) and not exists (select 1 from public.user_achievements a where a.user_id = u and a.achievement = x.id)
  loop
    insert into public.user_achievements (user_id, achievement) values (u, e) on conflict do nothing;
    if not leise then perform intern.neuigkeit(u, 'erfolg', e); end if;
  end loop;
end $$;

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
  perform intern.erfolge_geben(u, true);
  return public.mein_stand();
end $$;
