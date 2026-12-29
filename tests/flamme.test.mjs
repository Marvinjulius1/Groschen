import assert from 'node:assert/strict';
import test from 'node:test';
import { DEKO, OUTFITS, SELTENES } from '@/content';
import { ereignisHeute } from '@/lesson/ereignis';
import { bauplatz, istOffen, offeneSzenen, SZENEN, werSteht } from '@/lesson/nachbarn';
import { AUS, flammeAm, lerntag, neuere, woche } from '@/state/flamme';
import { heute, START, weiter } from '@/state/regeln';

const lerne = (...tage) => tage.reduce(lerntag, AUS), fertig = (lektion, modus = 'lektion') => ({ t: 'geschafft', lektion, modus });
test('Flamme: ein Tag zählt einmal, ein Tag Pause ist drin, danach neu. Rekord bleibt', () => {
  assert.equal(lerne('2026-12-30', '2026-12-30').reihe, 1);
  assert.equal(lerne('2026-12-30', '2026-12-31', '2027-1-1').reihe, 3);
  assert.equal(lerne('2026-12-30', '2027-1-1').reihe, 2);
  const f = lerne('2026-12-28', '2026-12-29', '2026-12-30', '2027-1-2');
  assert.deepEqual([f.reihe, f.rekord, f.tage], [1, 3, 4]);
  assert.equal(lerntag(f, '2026-12-31'), f, 'zurückgestellte Uhr ändert nichts');
  assert.equal(lerne('2027-3-27', '2027-3-28', '2027-3-29').reihe, 3, 'Zeitumstellung');
});
test('Flamme: Anzeige am Tag, nach Pause und nach langer Pause', () => {
  const f = lerne('2027-1-4', '2027-1-5');
  assert.deepEqual(['2027-1-5', '2027-1-6', '2027-1-7', '2027-1-8'].map((t) => flammeAm(f, t)), [{ reihe: 2, heute: true }, { reihe: 2, heute: false }, { reihe: 2, heute: false }, { reihe: 0, heute: false }]);
  assert.deepEqual(woche(f, '2027-1-6').map((t) => [t.an, t.heute, t.spaeter].map(Number).join('')), ['100', '100', '010', '001', '001', '001', '001']);
});
test('Flamme: zwei Geräte, der neuere Lerntag gilt', () => {
  const f = lerne('2027-1-4', '2027-1-5');
  assert.equal(neuere(f, null), f);
  assert.deepEqual((({ reihe, rekord, tage, letzter }) => [reihe, rekord, tage, letzter])(neuere(f, { reihe: 9, rekord: 12, tage: 30, letzter: '2027-1-1' })), [2, 12, 30, '2027-1-5']);
  assert.equal(neuere(f, { reihe: 9, rekord: 12, tage: 30, letzter: '2027-1-6' }).reihe, 9);
});
test('Lerntag zählt bei Lektion und Mix, aber nicht beim Nachspielen vom Server', () => {
  assert.equal(weiter(START, fertig('konto')).flamme.reihe, 1);
  let s = weiter(weiter(START, fertig('konto')), { t: 'mix' });
  assert.deepEqual([s.flamme.reihe, s.flamme.tage, s.flamme.letzter], [1, 1, heute()]);
});
test('Bauplatz: heute neugierig, ab morgen ist wirklich jemand da', () => {
  assert.equal(bauplatz(START), undefined);
  const s = weiter(START, fertig('konto')), b = bauplatz(s);
  assert.deepEqual([b.haus, b.da], ['kiosk', false]); assert.equal(bauplatz(s, '2999-1-1').da, true); assert.equal(b.szene.wer.id, 'krueger');
});
test('Nachbarn: Kapitel öffnen sich mit dem Gebäude und der Reihe nach, einmal 10 Groschen', () => {
  let s = weiter(weiter(START, fertig('konto')), fertig('gehaltsabrechnung'));
  assert.deepEqual(offeneSzenen(s).map((x) => x.id), ['mia-1']); assert.equal(werSteht(s).filiale.id, 'mia');
  const vorher = s.groschen; s = weiter(weiter(s, { t: 'ereignis', id: 'mia-1' }), { t: 'ereignis', id: 'mia-1' });
  assert.equal(s.groschen, vorher + 10); assert.deepEqual(offeneSzenen(s).map((x) => x.id), ['mia-2']);
  assert.deepEqual(Object.keys(werSteht(s)), ['lohnbuero']); assert.ok(!istOffen(s, SZENEN.find((x) => x.id === 'mia-1')));
  assert.ok(ereignisHeute(s), 'ein Kapitel ersetzt kein Stadtereignis');
});
test('Outfits: kaufen, dann anziehen. Nichts anziehen, was einem nicht gehört', () => {
  const o = OUTFITS[0], reich = { ...START, groschen: o.preis };
  assert.deepEqual(weiter(reich, { t: 'anziehen', id: o.id }).traegt, []);
  const s = weiter(weiter(reich, { t: 'deko', id: o.id }), { t: 'anziehen', id: o.id });
  assert.deepEqual([s.groschen, s.deko, s.traegt, s.kleidOffen], [0, [o.id], [o.id], true]); assert.deepEqual(weiter(s, { t: 'ausziehen', id: o.id }).traegt, []);
  assert.equal(weiter({ ...START, groschen: 10 }, { t: 'deko', id: SELTENES[0].id }).groschen, 10);
  const ids = [...DEKO, ...OUTFITS, ...SELTENES].map((x) => x.id); assert.equal(new Set(ids).size, ids.length);
});
