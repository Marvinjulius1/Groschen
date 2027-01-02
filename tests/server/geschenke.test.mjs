/** Geschenke unter Nachbarn: wer darf schenken, wer sieht was, und was nach Blockieren oder Löschen übrig bleibt. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { befreunden, person, ruf, sql } from './hilfe.mjs';

const gaben = async (p) => (await ruf(p, 'bahnhof')).geschenke.map((x) => [x.von.username, x.was]);
test('Nur Nachbarn schenken, und je Person steht ein Geschenk da', async () => {
  const [a, b, fremd] = await Promise.all([person(), person(), person({ oeffentlich: true })]);
  await assert.rejects(ruf(a, 'schenken', { wem: b.id, was: 'blumen' }), /nicht_gefunden/);
  await assert.rejects(ruf(a, 'schenken', { wem: fremd.id, was: 'blumen' }), /nicht_gefunden/);
  await assert.rejects(ruf(a, 'schenken', { wem: a.id, was: 'blumen' }), /nicht_gefunden/);
  await befreunden(a, b);
  await assert.rejects(ruf(b, 'schenken', { wem: a.id, was: 'torte' }), /nicht_gefunden/); // b folgt a nicht
  await ruf(a, 'schenken', { wem: b.id, was: 'blumen' }); await ruf(a, 'schenken', { wem: b.id, was: 'laterne' });
  assert.deepEqual(await gaben(b), [[a.name, 'laterne']]);
  assert.equal((await ruf(a, 'profil', { name: b.name })).mein_geschenk, 'laterne');
  assert.deepEqual((await ruf(b, 'mein_stand')).geschenke, ['laterne']);
  await assert.rejects(ruf(a, 'schenken', { wem: b.id, was: 'beleidigung' }));
  await ruf(a, 'schenken', { wem: b.id, was: null }); assert.deepEqual(await gaben(b), []);
});
test('Andere Gäste sehen die Geschenke, aber nicht, von wem sie sind', async () => {
  const [a, b, gast, fremd] = await Promise.all([person(), person(), person(), person()]);
  await befreunden(a, b); await befreunden(gast, b); await ruf(a, 'schenken', { wem: b.id, was: 'windrad' });
  const p = await ruf(gast, 'profil', { name: b.name });
  assert.deepEqual(p.bahnhof.geschenke, ['windrad']); assert.equal(p.mein_geschenk, null); assert.ok(!JSON.stringify(p).includes(a.name) && !JSON.stringify(p).includes(a.id));
  const q = await ruf(fremd, 'profil', { name: b.name }); assert.equal(q.bahnhof, undefined); assert.ok(!('mein_geschenk' in q));
  // Direkt an die Tabelle kommt niemand, auch nicht an das eigene Geschenk.
  for (const x of [a, b, gast]) { const { data, error } = await x.c.from('gifts').select('*'); assert.ok(error); assert.equal(data, null); }
  const { error } = await a.c.from('gifts').insert({ giver: gast.id, receiver: b.id, kind: 'torte' }); assert.ok(error);
});
test('Am Bahnhof stehen die neuesten sechs, in der Liste alle', async () => {
  const b = await person(), l = await Promise.all(Array.from({ length: 7 }, () => person())), was = ['blumen', 'laterne', 'ballon', 'torte', 'windrad', 'baeumchen', 'blumen'];
  for (const [i, p] of l.entries()) { await befreunden(p, b); await ruf(p, 'schenken', { wem: b.id, was: was[i] }); }
  assert.deepEqual((await ruf(b, 'mein_stand')).geschenke, was.slice(1)); assert.equal((await gaben(b)).length, 7);
});
test('Wegräumen, entfernen, blockieren, sperren und löschen räumen Geschenke weg', async () => {
  const [a, b] = await Promise.all([person(), person()]); await befreunden(a, b); await befreunden(b, a);
  const gib = () => ruf(a, 'schenken', { wem: b.id, was: 'torte' });
  await gib(); await ruf(a, 'geschenk_entfernen', { von: b.id }); assert.equal((await gaben(b)).length, 1); // wirkt nur beim eigenen Bahnhof
  await ruf(b, 'geschenk_entfernen', { von: a.id }); assert.deepEqual(await gaben(b), []);
  await gib(); sql(`update public.profiles set suspended = true where id = '${a.id}'`); assert.deepEqual(await gaben(b), []); assert.deepEqual((await ruf(b, 'mein_stand')).geschenke, []);
  sql(`update public.profiles set suspended = false where id = '${a.id}'`);
  await ruf(b, 'follower_entfernen', { wer: a.id }); assert.deepEqual(await gaben(b), []);
  const [c, d] = await Promise.all([person(), person()]); await befreunden(c, d); await befreunden(d, c);
  await ruf(c, 'schenken', { wem: d.id, was: 'ballon' }); await ruf(d, 'schenken', { wem: c.id, was: 'blumen' });
  const daten = await ruf(c, 'meine_daten'); assert.equal(daten.geschenke_von_mir[0].was, 'ballon'); assert.equal(daten.geschenke_fuer_mich[0].von, d.name);
  await ruf(d, 'blockieren', { wen: c.id }); assert.deepEqual([...await gaben(c), ...await gaben(d)], []);
  await assert.rejects(ruf(c, 'schenken', { wem: d.id, was: 'ballon' }), /nicht_gefunden/);
  const [e, f] = await Promise.all([person(), person()]); await befreunden(e, f); await ruf(e, 'schenken', { wem: f.id, was: 'laterne' });
  await ruf(e, 'konto_loeschen'); assert.deepEqual(await gaben(f), []); assert.equal(sql(`select count(*) from public.gifts where giver = '${e.id}'`), '0');
});
test('Ohne Anmeldung geht nichts, und massenhaft schenken auch nicht', async () => {
  const [a, b] = await Promise.all([person(), person()]); await befreunden(a, b);
  const { neuerClient } = await import('./hilfe.mjs'); const { error } = await neuerClient().rpc('schenken', { wem: b.id, was: 'torte' }); assert.ok(error);
  sql(`insert into intern.bremsspur (user_id, kind) select '${a.id}', 'schenken' from generate_series(1, 60)`);
  await assert.rejects(ruf(a, 'schenken', { wem: b.id, was: 'torte' }), /zu_schnell/);
});
test('Wer entfolgt, nimmt sein Geschenk mit, das der anderen Person bleibt', async () => {
  const [a, b] = await Promise.all([person(), person()]); await befreunden(a, b); await befreunden(b, a);
  await ruf(a, 'schenken', { wem: b.id, was: 'torte' }); await ruf(b, 'schenken', { wem: a.id, was: 'blumen' });
  await ruf(a, 'entfolgen', { wem: b.id }); assert.deepEqual(await gaben(b), []); assert.deepEqual(await gaben(a), [[b.name, 'blumen']]);
});
test('Zurücknehmen geht auch, wenn die Stadt inzwischen versteckt ist', async () => {
  const [a, b] = await Promise.all([person(), person()]); await befreunden(a, b); await ruf(a, 'schenken', { wem: b.id, was: 'torte' });
  await ruf(b, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'niemand', erfolge: 'follower', aktivitaet: 'niemand' });
  const p = await ruf(a, 'profil', { name: b.name }); assert.equal(p.bahnhof, undefined); assert.equal(p.mein_geschenk, 'torte');
  await ruf(a, 'schenken', { wem: b.id, was: null }); assert.deepEqual(await gaben(b), []);
});
