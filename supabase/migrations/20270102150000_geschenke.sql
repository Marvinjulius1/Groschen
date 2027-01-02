-- Geschenke unter Nachbarn: feste Auswahl, kein Text. Je Person steht höchstens eines da.
-- Namen sieht nur, wer beschenkt wurde. Andere Gäste sehen nur die Dinge am Bahnhof.
create type public.geschenk as enum ('blumen', 'laterne', 'ballon', 'torte', 'windrad', 'baeumchen');
create table public.gifts (
  giver uuid not null references public.profiles (id) on delete cascade,
  receiver uuid not null references public.profiles (id) on delete cascade,
  kind public.geschenk not null,
  created_at timestamptz not null default now(),
  primary key (giver, receiver),
  check (giver <> receiver)
);
create index on public.gifts (receiver, created_at desc);
-- Niemand kommt direkt an die Tabelle, nur über die Funktionen unten.
alter table public.gifts enable row level security;
revoke all on public.gifts from anon, authenticated;

/** Die neuesten sechs Geschenke, ohne Namen. */
create function intern.geschenke(wen uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(x.kind order by x.created_at, x.giver), '[]') from (
    select g.kind, g.created_at, g.giver from public.gifts g join public.profiles p on p.id = g.giver where g.receiver = wen and not p.suspended order by g.created_at desc, g.giver limit 6) x
$$;
create function public.schenken(wem uuid, was public.geschenk) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  if was is null then delete from public.gifts where giver = u and receiver = wem; return; end if;
  if wem is null or wem = u or not intern.folgt(u, wem) or not intern.darf_sehen(wem, 'stadt') then raise exception 'nicht_gefunden'; end if;
  perform intern.bremse(u, 'schenken', 60, '1 day');
  insert into public.gifts (giver, receiver, kind) values (u, wem, was) on conflict (giver, receiver) do update set kind = excluded.kind, created_at = now();
end $$;
create function public.geschenk_entfernen(von uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin delete from public.gifts where giver = von and receiver = u; end $$;
/** Wer jemanden nicht mehr als Nachbarn hat, lässt dort auch nichts stehen. Sonst bliebe der Name da, und zurücknehmen ginge nicht mehr. */
create function intern.geschenk_weg() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from public.gifts where giver = old.follower and receiver = old.followed; return old; end $$;
create trigger geschenk_weg after delete on public.follows for each row execute function intern.geschenk_weg();
revoke execute on function intern.geschenk_weg() from public, anon, authenticated;
revoke execute on function intern.geschenke(uuid), public.schenken(uuid, public.geschenk), public.geschenk_entfernen(uuid) from public, anon;
revoke execute on function intern.geschenke(uuid) from authenticated;
grant execute on function public.schenken(uuid, public.geschenk), public.geschenk_entfernen(uuid) to authenticated;

-- Ab hier bekannte Funktionen, jeweils nur um die Geschenke ergänzt.
create or replace function intern.karte(wen uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', id, 'username', username, 'avatar', avatar)
    || case when intern.darf_sehen(id, 'stadt') then jsonb_build_object('bahnhof', jsonb_build_object('stufe', intern.bahnhof_stufe(id), 'teile', station, 'geschenke', intern.geschenke(id))) else '{}' end from public.profiles where id = wen
$$;
create or replace function public.profil(name text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); p public.profiles; begin
  select * into p from public.profiles where username = lower(btrim(coalesce(name, '')));
  if p.id is null or (p.id <> u and not intern.folgt(u, p.id)) then perform intern.bremse(u, 'suche', 30, '1 hour'); end if;
  if p.id is null or (p.suspended and p.id <> u) or intern.blockiert(u, p.id) then return null; end if;
  return intern.karte(p.id) || jsonb_build_object('privat', not p.is_public, 'ich', p.id = u,
    'beziehung', coalesce((select status::text from public.follows where follower = u and followed = p.id), 'keine'),
    'folgt_mir', coalesce((select status::text from public.follows where follower = p.id and followed = u), 'keine'))
  || case when intern.folgt(u, p.id) then jsonb_build_object('mein_geschenk', (select kind from public.gifts where giver = u and receiver = p.id)) else '{}' end
  || case when intern.darf_sehen(p.id, 'profil') then jsonb_build_object('follower', (select count(*) from public.follows where followed = p.id and status = 'bestaetigt'), 'gefolgt', (select count(*) from public.follows where follower = p.id and status = 'bestaetigt')) else '{}' end
  || case when intern.darf_sehen(p.id, 'stadt') then jsonb_build_object('stufen', (select coalesce(jsonb_object_agg(building, stage), '{}') from public.city_buildings where user_id = p.id), 'deko', (select coalesce(jsonb_agg(item), '[]') from public.city_items where user_id = p.id)) else '{}' end
  || case when intern.darf_sehen(p.id, 'erfolge') then jsonb_build_object('angeheftet', p.pinned, 'erfolge', (select coalesce(jsonb_agg(achievement order by reached_at), '[]') from public.user_achievements where user_id = p.id)) else '{}' end;
end $$;
create or replace function public.bahnhof() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  return jsonb_build_object(
    'anfragen', (select coalesce(jsonb_agg(intern.karte(follower) order by created_at desc), '[]') from public.follows where followed = u and status = 'angefragt'),
    'ich_folge', (select coalesce(jsonb_agg(intern.karte(followed) || jsonb_build_object('status', f.status) order by f.created_at desc), '[]') from public.follows f join public.profiles p on p.id = f.followed where follower = u and not p.suspended),
    'follower', (select coalesce(jsonb_agg(intern.karte(follower) order by f.created_at desc), '[]') from public.follows f join public.profiles p on p.id = f.follower where followed = u and status = 'bestaetigt' and not p.suspended),
    'blockiert', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'username', p.username, 'avatar', p.avatar) order by b.created_at desc), '[]') from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = u),
    'geschenke', (select coalesce(jsonb_agg(x.j order by x.am desc), '[]') from (
      select g.created_at am, jsonb_build_object('von', intern.karte(g.giver), 'was', g.kind) j from public.gifts g join public.profiles p on p.id = g.giver
      where g.receiver = u and not p.suspended and not intern.blockiert(u, g.giver) order by g.created_at desc limit 60) x),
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
    'bahnhof', p.station, 'geschenke', intern.geschenke(u), 'gutschrift', p.note_credit,
    'lernwochen', (select coalesce(jsonb_object_agg(to_char(week, 'FMYYYY-FMMM-FMDD'), days), '{}') from intern.lernwochen where user_id = u),
    'wochen', (select coalesce(jsonb_object_agg(to_char(w, 'FMYYYY-FMMM-FMDD'), n), '{}') from intern.uebungswochen(u)),
    'frei', (select coalesce(jsonb_agg(ref), '[]') from public.coin_transactions where user_id = u and kind = 'platz'),
    'schritte', (select count(*) from public.coin_transactions where user_id = u and kind = 'schritt'),
    'flamme', (select case when flame_last is not null then jsonb_build_object('reihe', flame_run, 'rekord', flame_best, 'tage', flame_days, 'letzter', to_char(flame_last, 'FMYYYY-FMMM-FMDD')) end from public.learning_counts where user_id = u),
    'zaehler', (select jsonb_build_object('rechnungen', calculations, 'gerettet', rescued) from public.learning_counts where user_id = u)
  ) from public.profiles p where p.id = u); -- leer, wenn noch kein Profil angelegt ist
end $$;
create or replace function public.blockieren(wen uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  if wen = u or not exists (select 1 from public.profiles where id = wen) then raise exception 'nicht_gefunden'; end if;
  insert into public.blocks (blocker, blocked) values (u, wen) on conflict do nothing;
  delete from public.follows where (follower = u and followed = wen) or (follower = wen and followed = u);
  delete from public.gifts where (giver = u and receiver = wen) or (giver = wen and receiver = u);
  delete from public.reactions r using public.activities a where a.id = r.activity and ((r.user_id = u and a.user_id = wen) or (r.user_id = wen and a.user_id = u));
  delete from public.goal_members m using public.goals g where g.id = m.goal and ((g.owner = u and m.user_id = wen) or (g.owner = wen and m.user_id = u));
end $$;
create or replace function public.follower_entfernen(wer uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  delete from public.gifts where giver = wer and receiver = u;
  delete from public.follows where follower = wer and followed = u;
  if found then insert into intern.abgelehnt values (wer, u) on conflict (follower, followed) do update set at = now(); end if;
end $$;
create or replace function public.meine_daten() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  perform intern.bremse(u, 'export', 10, '1 day');
  return jsonb_build_object('erstellt', now(), 'email', (select email from auth.users where id = u), 'anmeldungen', (select jsonb_agg(provider) from auth.identities where user_id = u),
    'profil', (select to_jsonb(p) from public.profiles p where id = u), 'sichtbarkeit', (select to_jsonb(p) from public.privacy_settings p where user_id = u),
    'zustimmungen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.consents p where user_id = u), 'pro', (select to_jsonb(p) - 'user_id' from public.entitlements p where user_id = u),
    'lektionen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.lesson_progress p where user_id = u), 'gebaeude', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.city_buildings p where user_id = u),
    'deko', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.city_items p where user_id = u), 'zaehler', (select to_jsonb(p) - 'user_id' from public.learning_counts p where user_id = u),
    'lernwochen', (select jsonb_agg(to_jsonb(p) - 'user_id') from intern.lernwochen p where user_id = u),
    'groschen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.coin_transactions p where user_id = u), 'erfolge', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.user_achievements p where user_id = u),
    'ich_folge', (select jsonb_agg(jsonb_build_object('name', p.username, 'status', f.status, 'seit', f.created_at)) from public.follows f join public.profiles p on p.id = f.followed where f.follower = u),
    'mir_folgen', (select jsonb_agg(jsonb_build_object('name', p.username, 'status', f.status, 'seit', f.created_at)) from public.follows f join public.profiles p on p.id = f.follower where f.followed = u),
    'geschenke_von_mir', (select jsonb_agg(jsonb_build_object('an', p.username, 'was', g.kind, 'am', g.created_at)) from public.gifts g join public.profiles p on p.id = g.receiver where g.giver = u),
    'geschenke_fuer_mich', (select jsonb_agg(jsonb_build_object('von', p.username, 'was', g.kind, 'am', g.created_at)) from public.gifts g join public.profiles p on p.id = g.giver where g.receiver = u),
    'blockiert', (select jsonb_agg(p.username) from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = u),
    'meldungen_von_mir', (select jsonb_agg(jsonb_build_object('grund', reason, 'am', created_at)) from public.reports where reporter = u),
    'neuigkeiten', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.activities p where user_id = u), 'reaktionen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.reactions p where user_id = u),
    'gemeinsame_ziele', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.goal_members p where user_id = u));
end $$;
