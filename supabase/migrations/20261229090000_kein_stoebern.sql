-- Öffentliche Profile findet man nur über den genauen Nutzernamen (Funktion profil, mit Bremse).
-- Bisher konnten Angemeldete die Tabellen direkt abfragen und so alle öffentlichen Profile auflisten.
-- Direkt lesbar ist jetzt nur noch Eigenes und das von Leuten, denen man bestätigt folgt.
create function intern.direkt_sehen(wen uuid, bereich text) returns boolean language sql stable security definer set search_path = '' as
$$ select (wen = (select auth.uid()) or intern.folgt((select auth.uid()), wen)) and intern.darf_sehen(wen, bereich) $$;
revoke execute on function intern.direkt_sehen(uuid, text) from public, anon;
grant execute on function intern.direkt_sehen(uuid, text) to authenticated;

alter policy "Profil" on public.profiles using (intern.direkt_sehen(id, 'profil'));
alter policy "Stadt" on public.city_buildings using (intern.direkt_sehen(user_id, 'stadt'));
alter policy "Deko" on public.city_items using (intern.direkt_sehen(user_id, 'stadt'));
alter policy "Erfolge" on public.user_achievements using (intern.direkt_sehen(user_id, 'erfolge'));
alter policy "Aktivitäten" on public.activities using (created_at > now() - interval '60 days' and intern.direkt_sehen(user_id, 'aktivitaet'));
revoke execute on function intern.darf_sehen(uuid, text) from authenticated;
