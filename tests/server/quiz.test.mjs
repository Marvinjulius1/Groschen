/** Quiz zu zweit: wer darf starten, wer sieht welche Antworten, und was es dafür gibt. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { befreunden, lerne, neuerClient, person, ruf, sql } from './hilfe.mjs';

const paar = async (...lektionen) => { const [a, b] = await Promise.all([person(), person()]); await befreunden(a, b); await befreunden(b, a); for (const l of lektionen) await Promise.all([lerne(a, l), lerne(b, l)]); return [a, b]; };
const groschen = async (p) => (await ruf(p, 'mein_stand')).groschen, A = [0, 1, 0, 1, 0], B = [1, 1, 1, 0, 0];
test('Nur gegenseitige Nachbarn mit gemeinsamer Lektion', async () => {
  const [a, b] = await Promise.all([person(), person({ oeffentlich: true })]); await Promise.all([lerne(a, 'konto'), lerne(b, 'konto')]);
  await assert.rejects(ruf(a, 'quiz_starten', { mit: b.id }), /nicht_gefunden/); await assert.rejects(ruf(a, 'quiz_starten', { mit: a.id }), /nicht_gefunden/);
  await ruf(a, 'folgen', { wem: b.id }); await assert.rejects(ruf(a, 'quiz_starten', { mit: b.id }), /nicht_gefunden/);
  const [c, d] = await paar(); await lerne(c, 'konto'); await lerne(d, 'karte');
  await assert.rejects(ruf(c, 'quiz_starten', { mit: d.id }), /nichts_gemeinsam/);
  await lerne(d, 'konto'); const q = await ruf(c, 'quiz_starten', { mit: d.id });
  assert.equal(new Set(q.fragen).size, 5); assert.ok(q.fragen.every((f) => f.startsWith('konto/')));
  const stamm = sql(`select count(distinct stamm) from intern.quizfragen where frage in (${q.fragen.map((f) => `'${f}'`)})`); assert.equal(stamm, '5');
  assert.equal(sql(`select min(n) >= 5 from (select count(distinct stamm) n from intern.quizfragen group by lektion) x`), 't');
});
test('Antworten der anderen sieht man erst, wenn beide fertig sind, und beide bekommen dasselbe', async () => {
  const [a, b] = await paar('konto', 'karte'), dritte = await person(), vorher = await Promise.all([groschen(a), groschen(b)]);
  const q = await ruf(a, 'quiz_starten', { mit: b.id }); assert.equal((await ruf(b, 'quiz_starten', { mit: a.id })).id, q.id); // Je Paar ist nur eins offen.
  assert.equal((await ruf(b, 'mein_stand')).quiz, 1);
  for (const falsch of [[0, 0], [0, 0, 0, 0, 9], [0, 0, 0, 0, -1], [0, 0, 0, 0, null], null]) await assert.rejects(ruf(a, 'quiz_antworten', { quiz: q.id, antworten: falsch }), /ungueltig/);
  await assert.rejects(ruf(dritte, 'quiz_antworten', { quiz: q.id, antworten: A }), /nicht_gefunden/); assert.deepEqual(await ruf(dritte, 'quiz_liste'), []);
  await ruf(a, 'quiz_antworten', { quiz: q.id, antworten: A });
  const sieht = (await ruf(b, 'quiz_liste'))[0]; assert.equal(sieht.andere, null); assert.equal(sieht.andere_fertig, true); assert.equal(sieht.meine, null);
  assert.deepEqual(await Promise.all([groschen(a), groschen(b)]), vorher); assert.equal((await ruf(a, 'mein_stand')).quiz, 0);
  const fertig = await ruf(b, 'quiz_antworten', { quiz: q.id, antworten: B }); assert.deepEqual([fertig.meine, fertig.andere, fertig.lohn], [B, A, 25]);
  assert.deepEqual((await ruf(a, 'quiz_antworten', { quiz: q.id, antworten: B })).meine, A); // Nachträglich ändern geht nicht.
  assert.deepEqual(await Promise.all([groschen(a), groschen(b)]), vorher.map((x) => x + 25));
  assert.equal((await ruf(a, 'mein_stand')).quiz, 1); await ruf(a, 'quiz_gesehen', { quiz: q.id }); assert.equal((await ruf(a, 'mein_stand')).quiz, 0); assert.equal((await ruf(b, 'mein_stand')).quiz, 1);
  // Das zweite Quiz am selben Tag macht Spaß, bringt diesem Paar aber nichts mehr.
  const q2 = await ruf(a, 'quiz_starten', { mit: b.id }); await ruf(a, 'quiz_antworten', { quiz: q2.id, antworten: A }); assert.equal((await ruf(b, 'quiz_antworten', { quiz: q2.id, antworten: B })).lohn, 0);
  assert.deepEqual(await Promise.all([groschen(a), groschen(b)]), vorher.map((x) => x + 25));
  assert.deepEqual((await ruf(a, 'meine_daten')).quizze[0].mit, b.name);
});
test('Gleichzeitig abschicken bucht nicht doppelt', async () => {
  const [a, b] = await paar('konto'), vor = await groschen(a), q = await ruf(a, 'quiz_starten', { mit: b.id });
  await Promise.all([a, b, a, b].map((p) => ruf(p, 'quiz_antworten', { quiz: q.id, antworten: A }))); assert.equal(await groschen(a), vor + 25);
});
test('Weglegen, Entfolgen, Blockieren und Löschen räumen auf', async () => {
  const [a, b] = await paar('konto'), weg = async () => assert.deepEqual([await ruf(a, 'quiz_liste'), await ruf(b, 'quiz_liste')], [[], []]);
  const q = await ruf(a, 'quiz_starten', { mit: b.id }); await ruf(b, 'quiz_beenden', { quiz: q.id }); await weg();
  await ruf(a, 'quiz_starten', { mit: b.id }); await ruf(a, 'entfolgen', { wem: b.id }); await weg();
  await befreunden(a, b); const r = await ruf(a, 'quiz_starten', { mit: b.id }); await ruf(a, 'quiz_antworten', { quiz: r.id, antworten: A }); await ruf(b, 'quiz_antworten', { quiz: r.id, antworten: B });
  await ruf(a, 'quiz_beenden', { quiz: r.id }); assert.equal((await ruf(b, 'quiz_liste')).length, 1); // Fertiges bleibt für beide.
  await ruf(b, 'blockieren', { wen: a.id }); await weg(); assert.equal(sql(`select count(*) from public.quizzes where id = '${r.id}'`), '0');
  const [c, d] = await paar('konto'), s = await ruf(c, 'quiz_starten', { mit: d.id }); await ruf(c, 'konto_loeschen'); assert.equal(sql(`select count(*) from public.quizzes where id = '${s.id}'`), '0');
});
test('Alte verschwinden, gesperrte und versteckte Städte bleiben außen vor, und es gibt eine Bremse', async () => {
  const [a, b] = await paar('konto'), q = await ruf(a, 'quiz_starten', { mit: b.id });
  sql(`update public.profiles set suspended = true where id = '${b.id}'`); assert.deepEqual(await ruf(a, 'quiz_liste'), []); await assert.rejects(ruf(a, 'quiz_antworten', { quiz: q.id, antworten: A }), /nicht_gefunden/); sql(`update public.profiles set suspended = false where id = '${b.id}'`);
  sql(`update public.quizzes set created_at = now() - interval '15 days' where id = '${q.id}'`); assert.equal((await ruf(b, 'mein_stand')).quiz, 0); assert.deepEqual(await ruf(a, 'quiz_liste'), []);
  await ruf(b, 'sichtbarkeit_aendern', { oeffentlich: false, stadt: 'niemand', erfolge: 'follower', aktivitaet: 'niemand' }); await assert.rejects(ruf(a, 'quiz_starten', { mit: b.id }), /quiz_geht_nicht/);
  sql(`insert into intern.bremsspur (user_id, kind) select '${b.id}', 'quiz' from generate_series(1, 10)`); await assert.rejects(ruf(b, 'quiz_starten', { mit: a.id }), /zu_schnell/);
  assert.ok((await neuerClient().rpc('quiz_liste')).error);
});
