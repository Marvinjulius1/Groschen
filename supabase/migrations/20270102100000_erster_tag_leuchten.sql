-- Die ersten drei Gebäude bringen zusammen 5 Scheine, damit der erste Ausbau am ersten Tag klappt.
-- Außerdem gibt es Kleidung und leuchtende Wahrzeichen für Scheine. Dieselbe Rechnung wie src/state/bahnhof.ts.
create or replace function intern.scheine(u uuid) returns int language sql stable security definer set search_path = '' as $$
  select (select note_credit from public.profiles where id = u)
    + (select (array[0, 1, 2, 5])[least(count(*), 3)::int + 1] from public.city_buildings where user_id = u)
    + (select coalesce(sum(case when mal >= alle then 5 else 0 end + case when voll >= alle then 10 else 0 end), 0) from (
        select count(*) alle, count(b.building) mal, count(*) filter (where b.stage >= 3) voll from intern.lektionen l
        left join public.city_buildings b on b.user_id = u and b.building = l.gebaeude group by l.viertel) v)::int
    + (select count(*) from public.user_achievements where user_id = u)::int
    + (select count(*) from intern.uebungswochen(u) where n >= 5)::int * 5
    - (select coalesce(sum(d.scheine), 0) from public.city_items i join intern.deko d on d.id = i.item where i.user_id = u)::int
$$;
-- Leuchten gibt es erst, wenn im Viertel ein Gebäude auf Stufe 3 steht.
create or replace function intern.bahnhof_offen(u uuid, d intern.deko) returns boolean language sql stable security definer set search_path = '' as $$
  select d.ab is null or (
    case when d.id ~ '^bahnhof-' then intern.bahnhof_stufe(u) = d.ab and (select count(*) from public.city_buildings where user_id = u) >= d.gebaeude else intern.bahnhof_stufe(u) >= d.ab end
    and (d.id !~ '^leucht-' or exists (select 1 from public.city_buildings b join intern.lektionen l on l.gebaeude = b.building where b.user_id = u and b.stage >= 3 and l.viertel = d.viertel))
    and (d.scheine = 0 or intern.scheine(u) >= d.scheine))
$$;
