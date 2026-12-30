/** Bahnhof, Scheine und Bauplätze auf dem Server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAHNHOF_STUFEN, GEBAEUDE } from '@/content';
import { bahnhofStufe, scheine } from '@/state/bahnhof';
import { START, weiter } from '@/state/regeln';
import { befreunden, ereignis, lerne, person, ruf, sql } from './hilfe.mjs';

const mit = async (p, ...e) => (await ruf(p, 'abgleichen', { ereignisse: e })).stand;
const kauf = (ref) => ereignis('deko', { ref });

test('Ausbauen geht nur mit genug Scheinen und nur der Reihe nach', async () => {
  const p = await person();
  await lerne(p, 'konto'); await lerne(p, 'karte');
  assert.deepEqual((await mit(p, kauf('bahnhof-2'), kauf('bahnhof-3'))).deko, [], 'zwei Scheine reichen nicht');
  await lerne(p, 'sparen');
  assert.deepEqual((await mit(p, kauf('bahnhof-3'))).deko, []);
  assert.deepEqual((await mit(p, kauf('bahnhof-2'), kauf('bahnhof-2'), kauf('bahnhof-3'))).deko, ['bahnhof-2']);
  assert.equal(sql(`select intern.scheine('${p.id}')`), '0');
});
test('App und Server zählen Scheine gleich, auch mit Übungstagen', async () => {
  const p = await person(), tag = new Date(), t = `${tag.getFullYear()}-${tag.getMonth() + 1}-${tag.getDate()}`; let s = START;
  for (const g of GEBAEUDE.slice(0, 8)) for (const modus of ['lektion', 'wiederholung', 'profi']) { s = weiter(s, { t: 'geschafft', lektion: g.lektion, modus }); await lerne(p, g.lektion, modus); }
  s = weiter(s, { t: 'mix' }); await mit(p, ereignis('mix', { bonus: t }), ereignis('mix', { bonus: t }));
  for (const x of BAHNHOF_STUFEN.slice(1)) { s = weiter(s, { t: 'deko', id: x.id }); await mit(p, kauf(x.id)); }
  const stand = await ruf(p, 'mein_stand');
  assert.equal(scheine(s), 33 - 13); assert.equal(sql(`select intern.scheine('${p.id}')`), String(scheine(s)));
  assert.equal(bahnhofStufe(stand.deko), 3); assert.equal(bahnhofStufe(s.deko), 3); assert.equal(stand.uebungstage, 1);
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
  await mit(b, kauf('bahnhof-2'), kauf('bf-bank')); await ruf(b, 'bahnhof_einrichten', { teile: ['bf-bank'] });
  await befreunden(a, b);
  assert.deepEqual((await ruf(a, 'profil', { name: b.name })).bahnhof, { stufe: 2, teile: ['bf-bank'] });
  assert.deepEqual((await ruf(a, 'bahnhof')).ich_folge[0].bahnhof, { stufe: 2, teile: ['bf-bank'] });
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
  const p = await person();
  const s = await ruf(p, 'uebernehmen', { geraet: { stufen: { filiale: 3 }, deko: ['bahnhof-3', 'bahnhof-2', 'bf-kirsche', 'bf-statue', 'brunnen'], frei: ['karte'], groschen: 25 } });
  assert.deepEqual([[...s.deko].sort(), s.frei, s.groschen], [['bahnhof-2', 'bf-kirsche', 'brunnen'], ['karte'], 25]);
});
