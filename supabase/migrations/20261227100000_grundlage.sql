-- Groschen: Tabellen und Zugriffsregeln.
-- Grundsatz: Alles ist verboten. Die App darf nur lesen, was eine Regel erlaubt.
-- Geschrieben wird ausschließlich über geprüfte Funktionen (siehe *_funktionen.sql).

create schema intern;
revoke all on schema intern from public;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.sicht as enum ('alle', 'follower', 'niemand');
create type public.folge_status as enum ('angefragt', 'bestaetigt');
create type public.meldegrund as enum ('name', 'belaestigung', 'gibt_sich_aus', 'zu_jung', 'anderes');
create type public.reaktion as enum ('stark', 'glueckwunsch', 'schoene_stadt');

------------------------------------------------------------------ Personen
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_.]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 24),
  avatar jsonb not null,
  is_public boolean not null default false,
  pinned text[] not null default '{}' check (cardinality(pinned) <= 3),
  suspended boolean not null default false,
  created_at timestamptz not null default now()
);
create table public.privacy_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  city public.sicht not null default 'follower',
  achievements public.sicht not null default 'follower',
  activity public.sicht not null default 'niemand'
);
create table public.consents (
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('mindestens_16', 'regeln')),
  version text not null,
  given_at timestamptz not null default now(),
  primary key (user_id, kind, version)
);
create table public.entitlements (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  pro_until timestamptz
);

------------------------------------------------------------------ Lernen und Stadt
create table public.lesson_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  lesson text not null,
  stage smallint not null check (stage between 1 and 3),
  reached_at timestamptz not null default now(),
  primary key (user_id, lesson, stage)
);
create index on public.lesson_progress (user_id, reached_at);
create table public.city_buildings (
  user_id uuid not null references public.profiles (id) on delete cascade,
  building text not null,
  stage smallint not null check (stage between 1 and 3),
  primary key (user_id, building)
);
create table public.city_items (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item text not null,
  bought_at timestamptz not null default now(),
  primary key (user_id, item)
);
-- Nur Zählerstände für Abzeichen. Welche Frage falsch war, erfährt der Server nie.
create table public.learning_counts (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  calculations int not null default 0,
  rescued int not null default 0,
  steps int not null default 0
);
-- Der Kontostand ist immer die Summe. Der eindeutige Schlüssel verhindert doppelte Buchungen.
create table public.coin_transactions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount int not null,
  kind text not null check (kind in ('stufe', 'mythos', 'deko', 'uebung', 'uebernahme', 'ziel')),
  ref text not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index on public.coin_transactions (user_id, created_at);

------------------------------------------------------------------ Erfolge
create table public.achievements (id text primary key, name text not null, description text not null);
create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement text not null references public.achievements (id),
  reached_at timestamptz not null default now(),
  primary key (user_id, achievement)
);

------------------------------------------------------------------ Freunde
create table public.follows (
  follower uuid not null references public.profiles (id) on delete cascade,
  followed uuid not null references public.profiles (id) on delete cascade,
  status public.folge_status not null,
  created_at timestamptz not null default now(),
  primary key (follower, followed),
  check (follower <> followed)
);
create index on public.follows (followed, status);
create table public.blocks (
  blocker uuid not null references public.profiles (id) on delete cascade,
  blocked uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);
create index on public.blocks (blocked);
create table public.reports (
  id bigint generated always as identity primary key,
  reporter uuid references public.profiles (id) on delete set null,
  reported uuid not null references public.profiles (id) on delete cascade,
  reason public.meldegrund not null,
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decision text check (decision in ('abgelehnt', 'name_zurueckgesetzt', 'gesperrt')),
  check (reporter <> reported)
);
create unique index on public.reports (reporter, reported) where decided_at is null;
create index on public.reports (created_at) where decided_at is null;
create index on public.reports (reported);

------------------------------------------------------------------ Neuigkeiten
create table public.activities (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('gebaut', 'fertig', 'erfolg')),
  ref text not null,
  created_at timestamptz not null default now(),
  unique (user_id, kind, ref)
);
create index on public.activities (user_id, created_at desc);
create table public.reactions (
  activity bigint not null references public.activities (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.reaktion not null,
  created_at timestamptz not null default now(),
  primary key (activity, user_id)
);
create index on public.reactions (user_id);

------------------------------------------------------------------ Gemeinsame Ziele
create table public.goals (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles (id) on delete cascade,
  target int not null default 12,
  created_at timestamptz not null default now(),
  reached_at timestamptz
);
create index on public.goals (owner);
create table public.goal_members (
  goal uuid not null references public.goals (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  joined_at timestamptz, -- leer = eingeladen, noch nicht dabei
  primary key (goal, user_id)
);
create index on public.goal_members (user_id);

------------------------------------------------------------------ Zentrale Schalter
create table public.app_config (key text primary key, value jsonb not null);
insert into public.app_config values
  ('kontopflicht', '"nach_erster_lektion"'), -- oder "nach_erstem_viertel" oder "aus"
  ('pro_offen', 'true'),
  ('anmeldung', '{"apple": false, "google": false}');

------------------------------------------------------------------ Nur für den Server
create table intern.admins (user_id uuid primary key references auth.users (id) on delete cascade);
create table intern.bremsspur (user_id uuid not null references auth.users (id) on delete cascade, kind text not null, at timestamptz not null default now());
create index on intern.bremsspur (user_id, kind, at);
create table intern.erledigt (user_id uuid not null references public.profiles (id) on delete cascade, event uuid not null, at timestamptz not null default now(), primary key (user_id, event));
create table intern.abgelehnt (follower uuid not null references public.profiles (id) on delete cascade, followed uuid not null references public.profiles (id) on delete cascade, at timestamptz not null default now(), primary key (follower, followed));
create table intern.sperrwoerter (wort text primary key, art text not null check (art in ('offiziell', 'beleidigung')));
-- Abbild der Inhaltsdateien, damit der Server Lektionen, Preise und Mythen kennt (npm run katalog).
create table intern.lektionen (id text primary key, gebaeude text not null unique, viertel text not null, pro boolean not null);
create table intern.deko (id text primary key, preis int not null check (preis >= 0), pro boolean not null);
create table intern.mythen (id text primary key);
alter table intern.admins enable row level security;
alter table intern.bremsspur enable row level security;
alter table intern.erledigt enable row level security;
alter table intern.abgelehnt enable row level security;
alter table intern.sperrwoerter enable row level security;
alter table intern.lektionen enable row level security;
alter table intern.deko enable row level security;
alter table intern.mythen enable row level security;

------------------------------------------------------------------ Wer darf was sehen?
create function intern.blockiert(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a)) $$;

create function intern.folgt(wer uuid, wem uuid) returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.follows where follower = wer and followed = wem and status = 'bestaetigt') $$;

-- Die eine Stelle, an der Sichtbarkeit entschieden wird. bereich: profil, stadt, erfolge, aktivitaet
create function intern.darf_sehen(wen uuid, bereich text) returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select case
      when wen = (select auth.uid()) then true
      when p.suspended or intern.blockiert((select auth.uid()), wen) then false
      -- Wer selbst gesperrt ist oder noch kein Profil hat, sieht niemanden.
      when not exists (select 1 from public.profiles ich where ich.id = (select auth.uid()) and not ich.suspended) then false
      when bereich = 'profil' then p.is_public or intern.folgt((select auth.uid()), wen)
      else (case bereich when 'stadt' then s.city when 'erfolge' then s.achievements when 'aktivitaet' then s.activity else 'niemand' end) = 'alle' and p.is_public
        or (case bereich when 'stadt' then s.city when 'erfolge' then s.achievements when 'aktivitaet' then s.activity else 'niemand' end) in ('alle', 'follower') and intern.folgt((select auth.uid()), wen)
    end
    from public.profiles p join public.privacy_settings s on s.user_id = p.id where p.id = wen), false)
$$;

-- "Alle" gibt es nur bei öffentlichen Profilen, auch wenn jemand die Oberfläche umgeht.
create function intern.sicht_pruefen() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if 'alle' in (new.city, new.achievements, new.activity) and not (select is_public from public.profiles where id = new.user_id) then
    raise exception 'nur_oeffentlich';
  end if;
  return new;
end $$;
create trigger sicht_pruefen before insert or update on public.privacy_settings for each row execute function intern.sicht_pruefen();
create function intern.wird_privat() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.is_public and not new.is_public then
    update public.privacy_settings set
      city = case city when 'alle' then 'follower' else city end,
      achievements = case achievements when 'alle' then 'follower' else achievements end,
      activity = case activity when 'alle' then 'follower' else activity end
    where user_id = new.id;
  end if;
  return new;
end $$;
create trigger wird_privat after update of is_public on public.profiles for each row execute function intern.wird_privat();

do $$ declare t text; begin
  foreach t in array array['profiles','privacy_settings','consents','entitlements','lesson_progress','city_buildings','city_items','learning_counts','coin_transactions','achievements','user_achievements','follows','blocks','reports','activities','reactions','goals','goal_members','app_config'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    if t <> 'reports' then execute format('grant select on public.%I to authenticated', t); end if;
  end loop;
end $$;
grant usage on schema intern to authenticated;
grant execute on function intern.darf_sehen(uuid, text) to authenticated;
grant select on public.app_config to anon;

create policy "Schalter lesen" on public.app_config for select to anon, authenticated using (true);
create policy "Liste der Abzeichen" on public.achievements for select to authenticated using (true);
create policy "Profil" on public.profiles for select to authenticated using (intern.darf_sehen(id, 'profil'));
create policy "Stadt" on public.city_buildings for select to authenticated using (intern.darf_sehen(user_id, 'stadt'));
create policy "Deko" on public.city_items for select to authenticated using (intern.darf_sehen(user_id, 'stadt'));
create policy "Erfolge" on public.user_achievements for select to authenticated using (intern.darf_sehen(user_id, 'erfolge'));
create policy "Aktivitäten" on public.activities for select to authenticated using (created_at > now() - interval '60 days' and intern.darf_sehen(user_id, 'aktivitaet'));
create policy "Nur ich" on public.privacy_settings for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.consents for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.entitlements for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.lesson_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.learning_counts for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.coin_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "Nur ich" on public.blocks for select to authenticated using (blocker = (select auth.uid()));
create policy "Beide Seiten" on public.follows for select to authenticated using ((select auth.uid()) in (follower, followed));
create policy "Eigene Reaktion" on public.reactions for select to authenticated using (user_id = (select auth.uid()));
create policy "Eigene Ziele" on public.goal_members for select to authenticated using (user_id = (select auth.uid()));
create policy "Eigene Ziele" on public.goals for select to authenticated using (exists (select 1 from public.goal_members m where m.goal = id and m.user_id = (select auth.uid())));
-- reports hat bewusst keine Regel: niemand liest Meldungen direkt.
