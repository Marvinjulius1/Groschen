/** Bahnhof, Scheine, Bauplätze und Anleitung ohne Server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, GEBAEUDE } from '@/content';
import { bahnhofBau, bahnhofStufe, scheine } from '@/state/bahnhof';
import { ergaenzt, FERTIG, START, tagVoll, weiter } from '@/state/regeln';
import { SCHEINE } from '@/config/spiel';
import { zeichneBahnhof, zeichneSchmuck } from '@/city/zeichnen';

const L = GEBAEUDE.map((g) => g.lektion), lern = (s, l, modus = 'lektion') => weiter(s, { t: 'geschafft', lektion: l, modus });
test('Scheine gibt es fürs Lernen, einmal je Stufe, und einen je Übungstag', () => {
  let s = lern(START, L[0]); s = lern(s, L[0]); assert.equal(scheine(s), 1);
  s = lern(lern(s, L[0], 'wiederholung'), L[0], 'profi'); assert.equal(scheine(s), 4);
  s = weiter(weiter(s, { t: 'mix' }), { t: 'mix' }); assert.equal(scheine(s), 5);
});
test('Stufen gehen der Reihe nach und kosten nur Scheine', () => {
  let s = lern(lern(lern(START, L[0]), L[1]), L[2]); const vorher = s.groschen;
  assert.equal(bahnhofStufe(weiter(s, { t: 'deko', id: 'bahnhof-3' }).deko), 1);
  s = weiter(s, { t: 'deko', id: 'bahnhof-2' });
  assert.deepEqual([bahnhofStufe(s.deko), scheine(s), s.groschen], [2, 0, vorher]);
});
test('der größte Bahnhof ist allein mit Lektionen nicht zu schaffen, aber mit etwas Üben', () => {
  const kosten = BAHNHOF_STUFEN.reduce((n, x) => n + x.scheine, 0), lektionen = GEBAEUDE.length * SCHEINE.reduce((a, b) => a + b, 0);
  assert.ok(kosten > lektionen && kosten - lektionen < 60, `${kosten} von ${lektionen}`);
});
test('Schmuck: kaufen, aufstellen, wegräumen. Nur ein Dach zur Zeit', () => {
  let s = { ...START, groschen: 1000 };
  assert.equal(weiter(s, { t: 'deko', id: 'bf-statue' }).deko.length, 0, 'erst ab Stufe 4');
  for (const id of ['bf-dach-blau', 'bf-dach-gruen', 'bf-bank']) s = weiter(weiter(s, { t: 'deko', id }), { t: 'aufstellen', id });
  assert.deepEqual(s.bahnhof, ['bf-dach-gruen', 'bf-bank']); assert.equal(s.groschen, 1000 - 350);
  assert.equal(bahnhofBau(1, s.bahnhof).dach, '#00b25b');
  assert.deepEqual(weiter(s, { t: 'wegstellen', id: 'bf-bank' }).bahnhof, ['bf-dach-gruen']);
});
test('drei neue Häuser am Tag, dann Bauplatz kaufen oder wiederholen', () => {
  let s = lern(lern(lern(START, L[0]), L[1]), L[2]);
  assert.ok(tagVoll(s, L[3], 3)); assert.ok(!tagVoll(s, L[0], 3), 'Wiederholen geht'); assert.ok(!tagVoll(s, L[3], 0), 'abgeschaltet');
  assert.ok(!tagVoll({ ...s, angefangen: { lektion: L[3] } }, L[3], 3), 'Angefangenes darf man beenden');
  const k = weiter(s, { t: 'platz', lektion: L[3] });
  assert.equal(k.groschen, s.groschen - 80); assert.ok(!tagVoll(k, L[3], 3)); assert.ok(tagVoll(k, L[4], 3));
  assert.equal(weiter(k, { t: 'platz', lektion: L[3] }).groschen, k.groschen, 'nur einmal');
  assert.equal(lern(k, L[3]).bauten.n, 3); assert.ok(!tagVoll({ ...s, bauten: { tag: '2020-1-1', n: 3 } }, L[3], 3), 'am nächsten Tag wieder frei');
});
test('ohne Netz Gekauftes überlebt den Abgleich', () => {
  let s = { ...lern(lern(lern(START, L[0]), L[1]), L[2]), konto: 'x' };
  const server = { ...JSON.parse(JSON.stringify(s)), id: "x", ereignisse: [], mythen: [], flamme: undefined };
  s = weiter(weiter(s, { t: 'platz', lektion: L[3], eid: 'e1' }), { t: 'deko', id: 'bahnhof-2', eid: 'e2' });
  const n = weiter(s, { t: 'server', stand: server, erledigt: [] });
  assert.deepEqual([n.frei, bahnhofStufe(n.deko), n.groschen], [[L[3]], 2, s.groschen]); assert.equal(n.bauten.n, 3);
});
test('die Anleitung kommt nur bei neuen Leuten', () => {
  assert.equal(START.anleitung, 0); assert.equal(ergaenzt({ begruesst: true }).anleitung, FERTIG); assert.equal(ergaenzt({}).anleitung, 0);
});
test('jeder Schmuck und jede Stufe hat ein eigenes Bild', () => {
  const bilder = BAHNHOF_STUFEN.map((_, i) => JSON.stringify(zeichneBahnhof(bahnhofBau(i + 1, [])))); assert.equal(new Set(bilder).size, 6);
  for (const t of BAHNHOF_TEILE.filter((x) => x.gruppe === 'platz')) {
    assert.ok(zeichneSchmuck(t.id)[0].length > 1, t.id);
    assert.notEqual(JSON.stringify(zeichneBahnhof(bahnhofBau(t.ab, [t.id]))), JSON.stringify(zeichneBahnhof(bahnhofBau(t.ab, []))), t.id);
  }
});
test('eine neu gestartete Anleitung überlebt den Abgleich, ein neues Handy braucht keine', () => {
  const server = { id: 'a', groschen: 40, stufen: { filiale: 1 }, deko: [], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 } }, ab = (s) => weiter(s, { t: 'server', stand: server, erledigt: [] });
  const neuesHandy = ab(START); assert.equal(neuesHandy.anleitung, FERTIG);
  for (const schritt of [0, 1]) assert.equal(ab(ab(weiter(neuesHandy, { t: 'anleitung', schritt }))).anleitung, schritt);
  assert.equal(ab(weiter(neuesHandy, { t: 'anleitung', schritt: FERTIG })).anleitung, FERTIG);
});
