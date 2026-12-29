-- Zubehör am Avatar: Andere sehen, was man sich mit Groschen verdient hat.
-- Es zählt nur, was wirklich gekauft ist. Die App kann nichts anlegen, was ihr der Server nicht glaubt.
create or replace function public.profil_aendern(anzeige text, avatar jsonb, angeheftet text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); a text[]; begin
  perform intern.bremse(u, 'profil', 60, '1 hour');
  select coalesce(array_agg(x order by i), '{}') into a from (select x, min(i) i from unnest(angeheftet) with ordinality q(x, i) where exists (select 1 from public.user_achievements where user_id = u and achievement = x) group by x order by min(i) limit 3) q;
  -- Das Zubehör bleibt, wie es ist. Dafür gibt es zubehoer_anlegen.
  update public.profiles p set display_name = intern.anzeigename(anzeige), pinned = a,
    avatar = intern.avatar(profil_aendern.avatar) || case when p.avatar ? 'zubehoer' then jsonb_build_object('zubehoer', p.avatar -> 'zubehoer') else '{}' end where p.id = u;
  return public.mein_stand();
end $$;

create function public.zubehoer_anlegen(teile text[]) returns jsonb language plpgsql security definer set search_path = '' as $$
declare u uuid := intern.mitglied(); z jsonb; begin
  perform intern.bremse(u, 'zubehoer', 120, '1 hour');
  select coalesce(jsonb_agg(x order by i), '[]') into z from (select x, min(i) i from unnest(teile) with ordinality q(x, i)
    where x like 'outfit-%' and exists (select 1 from public.city_items where user_id = u and item = x) group by x order by min(i) limit 4) q;
  update public.profiles p set avatar = p.avatar || jsonb_build_object('zubehoer', z) where p.id = u;
  return public.mein_stand();
end $$;
revoke execute on function public.zubehoer_anlegen(text[]) from public, anon;
grant execute on function public.zubehoer_anlegen(text[]) to authenticated;
