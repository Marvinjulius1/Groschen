/** Bahnhof, Scheine, Bauplätze und Anleitung ohne Server. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, GEBAEUDE, VIERTEL } from '@/content';
import { bahnhofBau, bahnhofStufe, fehltNoch, lerntageIn, montag, scheine } from '@/state/bahnhof';
import { ergaenzt, FERTIG, START, tagVoll, weiter } from '@/state/regeln';
import { SCHEINE } from '@/config/spiel';
import { ERFOLGE } from '@/state/erfolge';
import { zeichneMitDach } from '@/city/haus';
import { zeichneBahnhof, zeichneSchmuck, zeichneZug } from '@/city/zeichnen';

const L = GEBAEUDE.map((g) => g.lektion), lern = (s, l, modus = 'lektion') => weiter(s, { t: 'geschafft', lektion: l, modus });
const alle = (s, n, stufe = 1) => GEBAEUDE.slice(0, n).reduce((z, g) => ['lektion', 'wiederholung', 'profi'].slice(0, stufe).reduce((y, m) => lern(y, g.lektion, m), z), s);
const mitAbzeichen = (s, n) => ({ ...s, erfolge: Object.fromEntries(Array.from({ length: n }, (_, i) => [`x${i}`, '2027-1-1'])) });
test('Scheine gibt es für die ersten drei Häuser, fertige Viertel, Prachtviertel und Abzeichen, danach nicht für einzelne Lektionen', () => {
  const ohne = (s) => scheine({ ...s, erfolge: {} });
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((n) => ohne(alle(START, n, 3))), [0, 1, 2, 5, 5, 5]); assert.deepEqual([ohne(alle(START, 6)), ohne(alle(START, 6, 3)), ohne(alle(START, 36, 3))], [10, 20, 95]);
  assert.equal(scheine(mitAbzeichen(START, 3)), 3);
});
test('fünf Lerntage in einer Woche bringen fünf Scheine, über zwei Wochen verteilt nicht', () => {
  const uebe = (s, tage) => tage.reduce((z, tag) => weiter(z, { t: 'mix', tag, bonus: tag }), s);
  assert.equal(montag('2027-1-1'), '2026-12-28'); assert.equal(montag('2027-1-3'), '2026-12-28'); assert.equal(montag('2027-1-4'), '2027-1-4');
  const vier = ['2026-12-28', '2026-12-30', '2026-12-31', '2027-1-1'];
  assert.equal(scheine(uebe(START, [...vier, '2027-1-4'])), 0); assert.equal(scheine(uebe(START, [...vier, '2027-1-3'])), 5);
  assert.equal(scheine(uebe(START, [...vier, '2027-1-2', '2027-1-3'])), 5, 'mehr Tage bringen nicht mehr');
});
test('auch Lektion, Wiederholung und Profi-Aufgabe machen einen Lerntag, jeder Tag zählt einmal', () => {
  const tu = (s, modus, tag, l = L[0]) => weiter(s, { t: 'geschafft', lektion: l, modus, tag }); let s = START;
  for (const [i, m] of ['lektion', 'wiederholung', 'profi', 'profi'].entries()) { s = tu(s, m, `2027-1-${4 + i}`); s = tu(s, m, `2027-1-${4 + i}`, L[1]); s = weiter(s, { t: 'mix', tag: `2027-1-${4 + i}` }); }
  assert.deepEqual([lerntageIn(s.lernwochen, '2027-1-10'), scheine({ ...s, erfolge: {} })], [4, 2]);
  assert.equal(scheine({ ...tu(s, 'profi', '2027-1-10'), erfolge: {} }), 7);
  assert.deepEqual(tu(START, 'lektion', '2027-1-4', 'erfunden').lernwochen, {});
  const verlauf = ['2027-1-4', '2027-1-5']; assert.equal(lerntageIn(ergaenzt({ begruesst: true, flamme: { verlauf } }).lernwochen, '2027-1-4'), 2, 'die letzten Lerntage kommen mit');
});
test('ein Lerntag ohne Netz zählt nach dem Abgleich genau einmal', () => {
  let s = { ...START, konto: 'x' }; const server = { ...JSON.parse(JSON.stringify(s)), id: 'x', ereignisse: [], mythen: [], flamme: undefined };
  s = weiter(weiter(s, { t: 'geschafft', lektion: L[0], modus: 'lektion', eid: 'e1' }), { t: 'mix', eid: 'e2' }); const da = s.lernwochen;
  assert.equal(Object.keys(da).length, 1); assert.deepEqual(weiter(s, { t: 'server', stand: server, erledigt: [] }).lernwochen, da);
  assert.deepEqual(weiter(s, { t: 'server', stand: { ...server, lernwochen: da }, erledigt: ['e1'] }).lernwochen, da);
});
test('jede Stufe braucht Scheine und gelernte Gebäude, der Reihe nach', () => {
  const reich = mitAbzeichen(START, 40), kauf = (s, n) => bahnhofStufe(weiter(s, { t: 'deko', id: `bahnhof-${n}` }).deko);
  assert.equal(kauf(alle(reich, 2), 2), 1, 'Scheine allein reichen nicht'); assert.equal(kauf({ ...alle(START, 3), erfolge: {} }, 2), 2, 'der erste Ausbau klappt am ersten Tag'); assert.equal(kauf({ ...alle(START, 8), erfolge: {}, deko: ['bahnhof-2'] }, 3), 2, 'Gebäude allein reichen danach nicht');
  const s = alle(reich, 3); assert.equal(kauf(s, 3), 1); assert.equal(kauf(s, 2), 2);
  const n = weiter(s, { t: 'deko', id: 'bahnhof-2' }); assert.deepEqual([scheine(s) - scheine(n), n.groschen], [5, s.groschen]);
  assert.equal(fehltNoch(START), '3 Gebäude und 5 Scheine'); assert.equal(fehltNoch(mitAbzeichen(START, 4)), '3 Gebäude und 1 Schein');
});
test('der größte Bahnhof dauert lange, ist aber ohne Geld zu schaffen', () => {
  const kosten = BAHNHOF_STUFEN.reduce((n, x) => n + x.scheine, 0), fest = SCHEINE.start[3] + 6 * (SCHEINE.viertel + SCHEINE.pracht) + ERFOLGE.length * SCHEINE.abzeichen, wochen = (kosten - fest) / SCHEINE.woche;
  assert.ok(wochen > 26 && wochen < 52, `${wochen} Wochen`);
});
test('Besonderes kostet Scheine statt Groschen, und es gilt nur ein Stil', () => {
  let s = { ...mitAbzeichen(START, 60), groschen: 9000, deko: ['bahnhof-2', 'bahnhof-3'] }; const da = scheine(s);
  for (const id of ['bf-stil-winter', 'bf-stil-neon', 'bf-stil-zukunft']) s = weiter(weiter(s, { t: 'deko', id }), { t: 'aufstellen', id });
  assert.deepEqual([da - scheine(s), s.groschen, s.bahnhof], [35, 9000, ['bf-stil-neon']], 'Zukunft gibt es erst ab Stufe 4');
  assert.equal(weiter({ ...START, groschen: 9000, deko: ['bahnhof-2'] }, { t: 'deko', id: 'bf-zug-licht' }).deko.length, 1, 'Groschen helfen nicht');
});
test('Outfits für Scheine und leuchtende Wahrzeichen', () => {
  const k = (s, id) => weiter(s, { t: 'deko', id }), reich = { ...mitAbzeichen(START, 60), groschen: 9000 };
  assert.equal(k({ ...START, groschen: 99999 }, 'outfit-kristallkrone').deko.length, 0, 'Groschen helfen nicht');
  const s = k(k(reich, 'outfit-kristallkrone'), 'outfit-kristallkrone'); assert.deepEqual([scheine(reich) - scheine(s), s.groschen, s.deko.length], [30, 9000, 1]);
  assert.equal(k(alle(reich, 6, 2), 'leucht-taschengeld').deko.length, 0, 'erst ab Stufe 3');
  const da = alle(reich, 1, 3), an = k(da, 'leucht-taschengeld'); assert.equal(scheine(da) - scheine(an), 12); assert.equal(k(da, 'leucht-bank').deko.length, 0);
  for (const [i, v] of VIERTEL.entries()) for (const g of v.gebaeude) { const male = (deko) => zeichneMitDach(i, g, 3, deko), n = male([`leucht-${v.id}`]).length; assert.ok(n > male([]).length, g.id); assert.ok(n < male([]).length + 40, `${g.id}: ${n}`); assert.equal(zeichneMitDach(i, g, 2, [`leucht-${v.id}`]).length, zeichneMitDach(i, g, 2, []).length); }
});
test('wer Scheine nach der alten Rechnung gesammelt hat, behält sie', () => {
  const stufen = Object.fromEntries(GEBAEUDE.slice(0, 5).map((g) => [g.id, 3]));
  const s = ergaenzt({ begruesst: true, stufen, deko: ['bahnhof-2', 'bahnhof-3'], uebungstage: 2 }); // alt: 20 + 2 - 13
  assert.deepEqual([scheine(s), bahnhofStufe(s.deko)], [9, 3]); assert.equal(scheine(ergaenzt(JSON.parse(JSON.stringify(s)))), 9); assert.equal(ergaenzt({}).gutschrift, 0);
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
  let s = { ...lern(lern(lern(mitAbzeichen(START, 5), L[0]), L[1]), L[2]), konto: 'x' };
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
  const stile = BAHNHOF_TEILE.filter((x) => x.gruppe === 'stil'), zuege = BAHNHOF_TEILE.filter((x) => x.gruppe === 'zug');
  for (let n = 1; n <= 6; n++) assert.equal(new Set(['', ...stile.map((x) => x.id)].map((id) => JSON.stringify(zeichneBahnhof(bahnhofBau(n, [id]))))).size, stile.length + 1, `Stufe ${n}`);
  assert.equal(new Set(zuege.map((x) => JSON.stringify(zeichneZug(x.farbe)))).size, zuege.length);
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
