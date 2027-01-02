/** Bahnhof, Scheine und Bauplätze auf dem Server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAHNHOF_STUFEN, GEBAEUDE } from '@/content';
import { bahnhofStufe, mitLerntag, scheine } from '@/state/bahnhof';
import { START, weiter } from '@/state/regeln';
import { befreunden, ereignis, lerne, person, ruf, sql } from './hilfe.mjs';

const mit = async (p, ...e) => (await ruf(p, 'abgleichen', { ereignisse: e })).stand;
const kauf = (ref) => ereignis('deko', { ref });

/** Testgeld: So viele Scheine, als kämen sie aus der alten Rechnung. */
const schenke = (p, n) => sql(`update public.profiles set note_credit = ${n} where id = '${p.id}'`);

test('Ausbauen braucht Scheine und Gebäude und geht nur der Reihe nach', async () => {
  const p = await person();
  await lerne(p, 'konto'); await lerne(p, 'karte'); assert.equal(sql(`select intern.scheine('${p.id}')`), '2'); assert.deepEqual((await mit(p, kauf('bahnhof-2'))).deko, []);
  await lerne(p, 'sparen'); assert.deepEqual((await mit(p, kauf('bahnhof-2'), kauf('bahnhof-3'))).deko, ['bahnhof-2'], 'der erste Ausbau klappt am ersten Tag, der zweite nicht');
  const q = await person(); schenke(q, 30); await lerne(q, 'konto'); await lerne(q, 'karte');
  assert.deepEqual((await mit(q, kauf('bahnhof-2'), kauf('bahnhof-3'))).deko, [], 'zwei Gebäude reichen nicht');
  await lerne(q, 'sparen');
  assert.deepEqual((await mit(q, kauf('bahnhof-3'))).deko, []);
  assert.deepEqual((await mit(q, kauf('bahnhof-2'), kauf('bahnhof-2'), kauf('bahnhof-3'))).deko, ['bahnhof-2']);
  assert.equal(sql(`select intern.scheine('${q.id}')`), '30');
});
test('App und Server zählen Scheine gleich', async () => {
  const p = await person(), d = new Date(), tag = (n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; }; let s = START;
  sql(`update public.profiles set created_at = now() - interval '20 days' where id = '${p.id}'`);
  for (const g of GEBAEUDE.slice(0, 13)) for (const modus of g.viertel.id === GEBAEUDE[0].viertel.id ? ['lektion', 'wiederholung', 'profi'] : ['lektion']) { s = weiter(s, { t: 'geschafft', lektion: g.lektion, modus }); await lerne(p, g.lektion, modus); }
  for (let n = 15; n > 0; n--) { const e = n % 2 ? { bonus: tag(n), tag: tag(n) } : { tag: tag(n), lektion: GEBAEUDE[0].lektion, modus: 'profi' }, art = n % 2 ? 'mix' : 'geschafft'; s = weiter(s, { t: art, ...e }); await mit(p, ereignis(art, e), ereignis(art, e)); }
  const vor = await ruf(p, 'mein_stand'); s = { ...s, erfolge: vor.erfolge };
  assert.deepEqual(vor.lernwochen, s.lernwochen); assert.ok(scheine(s) >= 25, String(scheine(s))); assert.equal(sql(`select intern.scheine('${p.id}')`), String(scheine(s)));
  for (const x of BAHNHOF_STUFEN.slice(1)) { s = weiter(s, { t: 'deko', id: x.id }); await mit(p, kauf(x.id)); }
  const stand = await ruf(p, 'mein_stand');
  assert.equal(sql(`select intern.scheine('${p.id}')`), String(scheine(s))); assert.equal(bahnhofStufe(stand.deko), bahnhofStufe(s.deko)); assert.ok(bahnhofStufe(s.deko) >= 3);
});
test('Lerntage: nur Geschafftes, nicht in der Zukunft, und der Export zeigt sie', async () => {
  const p = await person(), d = new Date(), am = (n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; }, g = (x) => ereignis('geschafft', { lektion: 'konto', modus: 'lektion', ...x });
  let s = await mit(p, g({ tag: am(5) }), g({ tag: am(-60) }), g({ tag: 'quatsch' }), g({ lektion: 'erfunden', tag: am(0) }), g({ modus: 'profi', tag: am(0) })); assert.deepEqual(s.lernwochen, {});
  s = await mit(p, g({ flamme: { reihe: 1, letzter: am(0) } }), g({ tag: am(0) })); assert.deepEqual(s.lernwochen, mitLerntag({}, am(0)), 'auch ältere Apps, die nur die Flamme melden');
  assert.equal((await ruf(p, 'meine_daten')).lernwochen.length, 1);
});
test('Besonderes kostet Scheine, und zwar einmal', async () => {
  const p = await person(); schenke(p, 20); for (const l of ['konto', 'karte', 'sparen']) await lerne(p, l);
  assert.deepEqual((await mit(p, kauf('bf-zug-licht'), kauf('bahnhof-2'), kauf('bf-zug-licht'), kauf('bf-zug-licht'), kauf('bf-stil-neon'))).deko, ['bahnhof-2', 'bf-zug-licht']);
  assert.equal(sql(`select intern.scheine('${p.id}')`), '12');
  assert.ok((await p.c.from('profiles').update({ note_credit: 999 }).eq('id', p.id)).error, 'niemand schenkt sich selbst Scheine');
  assert.ok((await p.c.from('profiles').select('note_credit').limit(1)).error, 'und niemand liest sie bei anderen');
});
test('Outfits und Leuchten kosten Scheine, auch bei der Übernahme vom Gerät', async () => {
  const p = await person(); await lerne(p, 'konto'); assert.deepEqual((await mit(p, kauf('outfit-kristallkrone'), kauf('leucht-taschengeld'))).deko, []);
  schenke(p, 40); assert.deepEqual((await mit(p, kauf('leucht-taschengeld'), kauf('outfit-kristallkrone'), kauf('outfit-kristallkrone'))).deko, ['outfit-kristallkrone'], 'Leuchten erst ab Stufe 3');
  await lerne(p, 'konto', 'wiederholung'); await lerne(p, 'konto', 'profi'); assert.equal((await mit(p, kauf('leucht-taschengeld'))).deko.length, 1); schenke(p, 60);
  assert.equal((await mit(p, kauf('leucht-taschengeld'), kauf('leucht-bank'))).deko.length, 2); assert.equal(sql(`select intern.scheine('${p.id}')`), '19');
  assert.deepEqual((await ruf(p, 'zubehoer_anlegen', { teile: ['outfit-kristallkrone', 'outfit-neonvisier'] })).avatar.zubehoer, ['outfit-kristallkrone']);
  const q = await person(); schenke(q, 20); const s = await ruf(q, 'uebernehmen', { geraet: { stufen: { filiale: 3 }, deko: ['leucht-taschengeld', 'leucht-bank', 'outfit-kristallkrone'] } }); assert.deepEqual(s.deko, ['leucht-taschengeld']);
});
test('Schmuck braucht Groschen und Stufe. Aufstellen lässt sich nur Gekauftes', async () => {
  const p = await person();
  for (const l of ['konto', 'karte', 'sparen']) await lerne(p, l);
  assert.deepEqual((await mit(p, kauf('bf-bank'), kauf('bf-statue'), kauf('bf-kirsche'))).deko, ['bf-bank']);
  const s = await ruf(p, 'bahnhof_einrichten', { teile: ['bf-statue', 'bf-bank', 'bf-bank', 'outfit-krone', 'quatsch'] });
  assert.deepEqual([s.bahnhof, s.groschen], [['bf-bank'], 70]);
});
test('ein Bauplatz kostet einmal 80 Groschen und nur, wenn er noch gebraucht wird', async () => {
  const p = await person(), platz = (ref) => ereignis('platz', { ref });
  await lerne(p, 'konto'); assert.deepEqual((await mit(p, platz('karte'))).frei, [], '40 reichen nicht');
  await lerne(p, 'sparen');
  const s = await mit(p, platz('konto'), platz('erfunden'), platz('karte'), platz('karte'));
  assert.deepEqual([s.frei, s.groschen], [['karte'], 0]);
});
test('den Bahnhof sehen nur Leute, die auch die Stadt sehen dürfen', async () => {
  const [a, b, fremd] = await Promise.all([person(), person(), person()]);
  for (const l of ['konto', 'karte', 'sparen']) await lerne(b, l);
  schenke(b, 5); await mit(b, kauf('bahnhof-2'), kauf('bf-bank')); await ruf(b, 'bahnhof_einrichten', { teile: ['bf-bank'] });
  await befreunden(a, b);
  assert.deepEqual((await ruf(a, 'profil', { name: b.name })).bahnhof, { stufe: 2, teile: ['bf-bank'], geschenke: [] });
  assert.deepEqual((await ruf(a, 'bahnhof')).ich_folge[0].bahnhof, { stufe: 2, teile: ['bf-bank'], geschenke: [] });
  assert.ok(!('bahnhof' in (await ruf(fremd, 'profil', { name: b.name }))));
  await ruf(b, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'niemand', erfolge: 'follower', aktivitaet: 'niemand' });
  assert.ok(!('bahnhof' in (await ruf(a, 'profil', { name: b.name }))));
});
test('niemand setzt Bahnhof oder Scheine direkt', async () => {
  const p = await person();
  assert.ok((await p.c.from('profiles').update({ station: ['bf-krone'] }).eq('id', p.id)).error);
  assert.ok((await p.c.from('city_items').insert({ user_id: p.id, item: 'bahnhof-6' })).error);
  assert.ok((await p.c.rpc('platz_geben', { u: p.id, l: 'konto', bezahlt: true })).error);
});
test('beim Anlegen des Kontos kommt der Bahnhof nur so weit mit, wie die Scheine reichen', async () => {
  const p = await person(); schenke(p, 6);
  const s = await ruf(p, 'uebernehmen', { geraet: { stufen: { filiale: 3, kiosk: 1, sparturm: 1 }, deko: ['bahnhof-3', 'bahnhof-2', 'bf-kirsche', 'bf-statue', 'brunnen'], frei: ['karte'], groschen: 25 } });
  assert.deepEqual([[...s.deko].sort(), s.frei, s.groschen], [['bahnhof-2', 'bf-kirsche', 'brunnen'], ['karte'], 25]);
});
