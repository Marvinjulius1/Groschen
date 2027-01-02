/** Ziel, Nachfragen und Quiz: wann fragt wer, und was kommt als Nächstes? */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { GEBAEUDE, SPIELBAR, VIERTEL } from '@/content';
import { frischPlan } from '@/lesson/ablauf';
import { bauplatz, nachfragen, SZENEN, werSteht } from '@/lesson/nachbarn';
import { QUIZ, zusammen } from '@/lesson/quiz';
import { danach, faellig, geuebtAm, mitFrische, naechsteNachfrage } from '@/state/auffrischen';
import { plane } from '@/state/erinnerung';
import { plusTage } from '@/state/flamme';
import { ergaenzt, heute, START, weiter } from '@/state/regeln';
import { inReihe, naechstesHaus, ZIELE } from '@/state/ziel';

const mitZiel = (ziel, s = START) => weiter(s, { t: 'ziel', ziel });
test('Das Ziel bestimmt das erste Viertel, und kein Haus geht verloren', () => {
  assert.equal(naechstesHaus(START).id, SPIELBAR[0].id); assert.equal(naechstesHaus(mitZiel('alles')).id, SPIELBAR[0].id);
  for (const z of ['gehalt', 'wohnung', 'boerse']) assert.equal(naechstesHaus(mitZiel(z)).viertel.id, z);
  for (const z of ZIELE) assert.deepEqual(inReihe(z.id).map((g) => g.id).sort(), SPIELBAR.map((g) => g.id).sort());
  let s = mitZiel('wohnung'); for (const g of VIERTEL.find((v) => v.id === 'wohnung').gebaeude) s = weiter(s, { t: 'geschafft', lektion: g.lektion, modus: 'lektion' });
  assert.equal(naechstesHaus(s).id, SPIELBAR[0].id); assert.equal(bauplatz(s).haus, SPIELBAR[0].id);
  assert.equal(weiter(s, { t: 'neustart' }).einstellungen.ziel, 'wohnung');
});
test('Nachfragen kommen nach 2, 7 und 30 Tagen, dann ist Ruhe', () => {
  const t = '2027-1-30', s = { stufen: { a: 1 }, frische: geuebtAm({}, 'a', t) }, dran = (f, tag) => faellig({ ...s, frische: f }, tag).length;
  assert.equal(plusTage('2027-2-27', 2), '2027-3-1'); assert.equal(dran(s.frische, '2027-1-31'), 0); assert.equal(dran(s.frische, '2027-2-1'), 1); assert.equal(dran(s.frische, '2028-2-1'), 1);
  let f = geuebtAm(s.frische, 'a', '2027-2-1'); assert.equal(dran(f, '2027-2-7'), 0); assert.equal(dran(f, '2027-2-8'), 1);
  const frueh = geuebtAm(f, 'a', '2027-2-5'); assert.equal(frueh.a.n, 1); assert.equal(naechsteNachfrage({ ...s, frische: frueh }), '2027-2-12');
  f = geuebtAm(f, 'a', '2027-2-8'); assert.equal(dran(f, '2027-3-9'), 0); assert.equal(dran(f, '2027-3-10'), 1);
  f = geuebtAm(f, 'a', '2027-3-10'); assert.equal(dran(f, '2029-1-1'), 0); assert.match(danach(f.a), /sitzt/); assert.equal(naechsteNachfrage({ ...s, frische: f }), undefined);
  assert.equal(geuebtAm(f, 'a', '2027-4-1'), f);
});
test('Alte Spielstände starten versetzt, und die Nachfrage kostet nie etwas', () => {
  const stufen = Object.fromEntries(GEBAEUDE.map((g) => [g.id, 1])), s = ergaenzt({ v: 1, begruesst: true, stufen });
  assert.equal(Object.keys(s.frische).length, 36); assert.equal(faellig(s, heute()).length, 0); assert.ok(faellig(s, plusTage(heute(), 2)).length <= 2);
  const spaet = { ...s, frische: Object.fromEntries(GEBAEUDE.map((g) => [g.id, { am: plusTage(heute(), -9), n: 0 }])) }, haus = GEBAEUDE[3].id, n = weiter(spaet, { t: 'mix', haus });
  assert.ok(n.groschen > 0); assert.equal(n.frische[haus].n, 1); assert.deepEqual(n.stufen, spaet.stufen); assert.ok(!faellig(n, heute()).includes(haus));
  assert.equal(mitFrische(n, heute()), n);
});
const platzWer = (s, b) => { const p = bauplatz(s); return p?.da && p.szene?.wer === b; };
test('Nie steht jemand doppelt, und je Viertel fragt höchstens eine Person', () => {
  for (const wie of [3, 9, 20, 36]) for (const ereignisse of [{}, { 'mia-1': 'x', 'ben-1': 'x' }]) {
    const da = GEBAEUDE.slice(0, wie), s = { ...START, stufen: Object.fromEntries(da.map((g) => [g.id, 1])), ereignisse, frische: Object.fromEntries(da.map((g) => [g.id, { am: '2026-1-1', n: 0 }])) };
    const f = nachfragen(s), steht = werSteht(s), leute = f.map((x) => x.wer.id);
    assert.ok(f.length > 0 && f.length <= 3); assert.equal(new Set(leute).size, leute.length); for (const x of f) if (steht[x.haus] && !platzWer(s, steht[x.haus])) assert.equal(x.wer, steht[x.haus]); // Wer schon da steht, fragt selbst.
    assert.equal(new Set(f.map((x) => GEBAEUDE.find((g) => g.id === x.haus).viertel.id)).size, f.length);
    for (const x of f) assert.equal(frischPlan(s, x.haus, 'x').length, 3);
  }
  assert.deepEqual(frischPlan(START, GEBAEUDE[0].id, 'x'), []);
});
test('Was wackelt, wird zuerst gefragt', () => { const g = GEBAEUDE[0], s = { stufen: { [g.id]: 1 }, wackler: [`${g.lektion}/f2`] }; for (const k of ['a', 'b', 'c']) assert.ok(frischPlan(s, g.id, k).some((x) => x.ganz.id === 'f2')); });
test('Die Erinnerung erwähnt eine Nachfrage genau einmal', () => {
  const p = plane('19:00', new Date(2027, 0, 30, 12), false, false, '2027-2-1'); assert.deepEqual(p.map((x) => x.titel === 'Weißt du das noch?'), [false, false, true, false, false]);
});
test('Quiz: eindeutige Fragen, und gezählt wird gemeinsam', () => {
  assert.equal(new Set(QUIZ.map((q) => q.id)).size, QUIZ.length); assert.ok(QUIZ.every((q) => q.frage.antworten.length >= 2 && q.frage.antworten.length <= 6));
  const q = QUIZ.slice(0, 3), r = q.map((x) => x.frage.antworten.findIndex((a) => a.richtig)), f = q.map((x) => x.frage.antworten.findIndex((a) => !a.richtig)), ids = q.map((x) => x.id);
  assert.equal(zusammen(ids, [r[0], f[1], f[2]], [f[0], r[1], f[2]]), 2); assert.equal(zusammen(ids, r, f), 3);
});
test('Auch wenn alle Bewohner irgendwo stehen, wird an jedem Haus nachgefragt', () => {
  for (const ereignisse of [{}, Object.fromEntries(SZENEN.map((x) => [x.id, 'x']))]) for (const g of GEBAEUDE) {
    const s = { ...START, stufen: Object.fromEntries(GEBAEUDE.map((x) => [x.id, 1])), ereignisse, frische: { [g.id]: { am: '2026-1-1', n: 0 } } };
    assert.deepEqual(nachfragen(s).map((x) => x.haus), [g.id]);
  }
});
test('Alte Meldungen ohne Tag bringen die Nachfragen nicht durcheinander', () => { assert.deepEqual(geuebtAm({}, 'a', ''), {}); const f = { a: { am: '2027-1-1', n: 0 } }; assert.equal(geuebtAm(f, 'a', ''), f); });
