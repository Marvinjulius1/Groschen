-- Deko gibt es, sobald im Viertel das erste Gebäude steht. Für ein Dach muss genau dieses Haus stehen.
alter table intern.deko add column haus text;
create function intern.deko_offen(u uuid, d intern.deko) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from intern.lektionen l join public.city_buildings b on b.building = l.gebaeude
    where b.user_id = u and b.stage >= 1 and l.viertel = d.viertel and (d.haus is null or l.gebaeude = d.haus))
$$;
revoke execute on function intern.deko_offen(uuid, intern.deko) from public, anon, authenticated;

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
      if exists (select 1 from intern.ereignisse where id = e ->> 'ref') then perform intern.buche(u, 5, 'ereignis', e ->> 'ref'); end if;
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
    insert into intern.erledigt (user_id, event) values (u, eid);
  end loop;
  perform intern.erfolge_geben(u, false);
  perform intern.ziele_pruefen(u);
  delete from public.activities where user_id = u and created_at < now() - interval '60 days';
  delete from intern.erledigt where user_id = u and at < now() - interval '180 days';
  return jsonb_build_object('stand', public.mein_stand(), 'spaeter', spaeter);
end $$;
drop function intern.viertel_fertig(uuid, text);
