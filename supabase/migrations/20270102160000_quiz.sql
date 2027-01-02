-- Quiz zu zweit: Zwei Nachbarn beantworten dieselben 5 Fragen, jeder, wann er will. Beide Antworten sieht man erst, wenn beide fertig sind.
-- Niemand gewinnt oder verliert. Beide bekommen dasselbe.
alter table public.coin_transactions drop constraint coin_transactions_kind_check;
alter table public.coin_transactions add constraint coin_transactions_kind_check check (kind in ('stufe', 'mythos', 'deko', 'uebung', 'uebernahme', 'ziel', 'schritt', 'ereignis', 'bonus', 'platz', 'quiz'));

/** Alle Auswahlfragen. Gefüllt vom Katalog. stamm: Die zweite Form einer Frage hat denselben Stamm. */
create table intern.quizfragen (frage text primary key, lektion text not null references intern.lektionen (id) on delete cascade, stamm text not null, antworten smallint not null check (antworten between 2 and 6));
create index on intern.quizfragen (lektion);
alter table intern.quizfragen enable row level security;

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  starter uuid not null references public.profiles (id) on delete cascade,
  partner uuid not null references public.profiles (id) on delete cascade,
  questions text[] not null check (cardinality(questions) = 5),
  starter_answers smallint[], partner_answers smallint[],
  starter_reward smallint not null default 0, partner_reward smallint not null default 0,
  starter_seen boolean not null default false, partner_seen boolean not null default false,
  created_at timestamptz not null default now(), finished_at timestamptz,
  check (starter <> partner),
  check ((finished_at is not null) = (starter_answers is not null and partner_answers is not null))
);
create unique index quizzes_eins_offen on public.quizzes (least(starter, partner), greatest(starter, partner)) where finished_at is null;
create index on public.quizzes (starter);
create index on public.quizzes (partner);
create index on public.quizzes (created_at);
-- Niemand kommt direkt an die Tabelle, nur über die Funktionen unten.
alter table public.quizzes enable row level security;
revoke all on public.quizzes from anon, authenticated;

/** Ein Quiz aus Sicht von u. Die Antworten der anderen Person fehlen, bis beide fertig sind. */
create function intern.quiz(q public.quizzes, u uuid) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', q.id, 'mit', intern.karte(case when q.starter = u then q.partner else q.starter end), 'fragen', q.questions, 'am', q.created_at, 'von_mir', q.starter = u,
    'meine', case when q.starter = u then q.starter_answers else q.partner_answers end,
    'andere_fertig', case when q.starter = u then q.partner_answers else q.starter_answers end is not null,
    'andere', case when q.finished_at is not null then case when q.starter = u then q.partner_answers else q.starter_answers end end,
    'lohn', case when q.starter = u then q.starter_reward else q.partner_reward end,
    'gesehen', case when q.starter = u then q.starter_seen else q.partner_seen end)
$$;
/** Nachbarn sind hier nur zwei, die sich gegenseitig bestätigt haben. */
create function intern.sind_nachbarn(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select intern.folgt(a, b) and intern.folgt(b, a) and not intern.blockiert(a, b) and not exists (select 1 from public.profiles where id in (a, b) and suspended)
$$;
create function public.quiz_starten(mit uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); q public.quizzes; f text[]; begin
  if mit is null or mit = u or not intern.sind_nachbarn(u, mit) then raise exception 'nicht_gefunden'; end if;
  perform pg_advisory_xact_lock(hashtextextended('quiz' || least(u, mit)::text || greatest(u, mit)::text, 0));
  delete from public.quizzes where created_at < now() - interval '14 days';
  select * into q from public.quizzes where finished_at is null and least(starter, partner) = least(u, mit) and greatest(starter, partner) = greatest(u, mit);
  if found then return intern.quiz(q, u); end if;
  -- Die Fragen verraten, was beide gelernt haben. Deshalb nur, wenn man die Stadt sehen darf.
  if not intern.darf_sehen(mit, 'stadt') then raise exception 'quiz_geht_nicht'; end if;
  perform intern.bremse(u, 'quiz', 10, '1 day');
  with beide as (
    select l.id from intern.lektionen l where exists (select 1 from public.city_buildings where user_id = u and building = l.gebaeude and stage >= 1) and exists (select 1 from public.city_buildings where user_id = mit and building = l.gebaeude and stage >= 1)),
  form as (select distinct on (x.lektion, x.stamm) x.frage, x.lektion from intern.quizfragen x join beide b on b.id = x.lektion order by x.lektion, x.stamm, random()),
  rang as (select frage, row_number() over (partition by lektion order by random()) r from form)
  select array_agg(y.frage) into f from (select frage from rang order by r, random() limit 5) y;
  if coalesce(cardinality(f), 0) < 5 then raise exception 'nichts_gemeinsam'; end if;
  insert into public.quizzes (starter, partner, questions) values (u, mit, f) returning * into q;
  return intern.quiz(q, u);
end $$;
create function public.quiz_antworten(quiz uuid, antworten smallint[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); q public.quizzes; bezug text; begin
  select * into q from public.quizzes where id = quiz and u in (starter, partner) for update;
  if not found or not intern.sind_nachbarn(q.starter, q.partner) then raise exception 'nicht_gefunden'; end if;
  -- Zweimal abschicken ändert nichts, zum Beispiel nach einem Funkloch.
  if (case when q.starter = u then q.starter_answers else q.partner_answers end) is not null then return intern.quiz(q, u); end if;
  if antworten is null or array_ndims(antworten) <> 1 or cardinality(antworten) <> 5 or exists (
    select 1 from unnest(q.questions, antworten) as x (frage, wahl) left join intern.quizfragen k on k.frage = x.frage where x.wahl is null or x.wahl < 0 or x.wahl >= coalesce(k.antworten, 6)) then raise exception 'ungueltig'; end if;
  if q.starter = u then q.starter_answers := antworten; else q.partner_answers := antworten; end if;
  if q.starter_answers is not null and q.partner_answers is not null then
    q.finished_at := now();
    -- Je Paar einmal am Tag, und je Person höchstens viermal in 24 Stunden. Der Bezug nennt niemanden.
    bezug := to_char(now() at time zone 'Europe/Berlin', 'YYYY-MM-DD') || ':' || left(md5(least(q.starter, q.partner)::text || greatest(q.starter, q.partner)::text), 12);
    if (select count(*) from public.coin_transactions where user_id = q.starter and kind = 'quiz' and created_at > now() - interval '24 hours') < 4 and intern.buche(q.starter, 25, 'quiz', bezug) then q.starter_reward := 25; end if;
    if (select count(*) from public.coin_transactions where user_id = q.partner and kind = 'quiz' and created_at > now() - interval '24 hours') < 4 and intern.buche(q.partner, 25, 'quiz', bezug) then q.partner_reward := 25; end if;
  end if;
  update public.quizzes set starter_answers = q.starter_answers, partner_answers = q.partner_answers, starter_reward = q.starter_reward, partner_reward = q.partner_reward, finished_at = q.finished_at where id = q.id;
  return intern.quiz(q, u);
end $$;
/** Alle eigenen Quizze. Dabei verschwinden auch fremde, die älter als 14 Tage sind. */
create function public.quiz_liste() returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  delete from public.quizzes where created_at < now() - interval '14 days';
  return (select coalesce(jsonb_agg(intern.quiz(q, u) order by coalesce(q.finished_at, q.created_at) desc), '[]') from public.quizzes q where u in (q.starter, q.partner) and intern.sind_nachbarn(q.starter, q.partner));
end $$;
create function public.quiz_gesehen(quiz uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin
  update public.quizzes set starter_seen = starter_seen or starter = u, partner_seen = partner_seen or partner = u where id = quiz and u in (starter, partner) and finished_at is not null;
end $$;
/** Ein offenes Quiz weglegen. Die andere Person bekommt keine Nachricht darüber. */
create function public.quiz_beenden(quiz uuid) returns void language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); begin delete from public.quizzes where id = quiz and u in (starter, partner) and finished_at is null; end $$;
/** Wie viele auf einen warten: selbst dran oder ein neues Ergebnis. */
create function intern.quiz_wartet(u uuid) returns bigint language sql stable security definer set search_path = '' as $$
  select count(*) from public.quizzes q where u in (q.starter, q.partner) and q.created_at > now() - interval '14 days' and intern.sind_nachbarn(q.starter, q.partner)
    and case when q.starter = u then q.starter_answers is null or (q.finished_at is not null and not q.starter_seen) else q.partner_answers is null or (q.finished_at is not null and not q.partner_seen) end
$$;
/** Keine Nachbarn mehr, auch durch Blockieren: Dann sind die gemeinsamen Quizze sofort weg. */
create function intern.quiz_weg() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.quizzes where least(starter, partner) = least(old.follower, old.followed) and greatest(starter, partner) = greatest(old.follower, old.followed);
  return old;
end $$;
create trigger quiz_weg after delete on public.follows for each row execute function intern.quiz_weg();

revoke execute on function intern.quiz(public.quizzes, uuid), intern.sind_nachbarn(uuid, uuid), intern.quiz_wartet(uuid), intern.quiz_weg(), public.quiz_starten(uuid), public.quiz_antworten(uuid, smallint[]), public.quiz_liste(), public.quiz_gesehen(uuid), public.quiz_beenden(uuid) from public, anon;
revoke execute on function intern.quiz(public.quizzes, uuid), intern.sind_nachbarn(uuid, uuid), intern.quiz_wartet(uuid), intern.quiz_weg() from authenticated;
grant execute on function public.quiz_starten(uuid), public.quiz_antworten(uuid, smallint[]), public.quiz_liste(), public.quiz_gesehen(uuid), public.quiz_beenden(uuid) to authenticated;

-- Ab hier bekannte Funktionen, jeweils nur um das Quiz ergänzt.
create or replace function public.mein_stand() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare u uuid := intern.ich(); begin
  return (select jsonb_build_object(
    'id', p.id, 'username', p.username, 'anzeige', p.display_name, 'avatar', p.avatar, 'oeffentlich', p.is_public, 'angeheftet', p.pinned, 'gesperrt', p.suspended,
    'admin', exists (select 1 from intern.admins where user_id = u),
    'sicht', (select jsonb_build_object('stadt', city, 'erfolge', achievements, 'aktivitaet', activity) from public.privacy_settings where user_id = u),
    'follower', (select count(*) from public.follows where followed = u and status = 'bestaetigt'),
    'gefolgt', (select count(*) from public.follows where follower = u and status = 'bestaetigt'),
    'anfragen', (select count(*) from public.follows where followed = u and status = 'angefragt'),
    'quiz', intern.quiz_wartet(u),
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
    'quizze', (select jsonb_agg(jsonb_build_object('mit', p.username, 'fragen', q.questions, 'meine_antworten', case when q.starter = u then q.starter_answers else q.partner_answers end, 'am', q.created_at, 'fertig', q.finished_at)) from public.quizzes q join public.profiles p on p.id = case when q.starter = u then q.partner else q.starter end where u in (q.starter, q.partner)),
    'blockiert', (select jsonb_agg(p.username) from public.blocks b join public.profiles p on p.id = b.blocked where b.blocker = u),
    'meldungen_von_mir', (select jsonb_agg(jsonb_build_object('grund', reason, 'am', created_at)) from public.reports where reporter = u),
    'neuigkeiten', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.activities p where user_id = u), 'reaktionen', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.reactions p where user_id = u),
    'gemeinsame_ziele', (select jsonb_agg(to_jsonb(p) - 'user_id') from public.goal_members p where user_id = u));
end $$;
