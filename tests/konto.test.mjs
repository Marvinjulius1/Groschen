import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { VIERTEL } from '@/content';
import { ANFANG, FARBEN, GESICHTER, HUETE } from '@/konto/typen';
import { ladeEin, mussKonto } from '@/konto/pflicht';
import { ergaenzt, START, weiter } from '@/state/regeln';

let n = 0;
const mach = (s, ...a) => a.reduce((x, y) => weiter(x, { ...y, eid: `e${++n}` }), s);
const fertig = (lektion, modus = 'lektion') => ({ t: 'geschafft', lektion, modus });
const server = (mehr = {}) => ({ id: 'ich', groschen: 0, stufen: {}, deko: [], erfolge: {}, mythen: [], zaehler: { rechnungen: 0, gerettet: 0 }, ...mehr });
const konto = (mehr) => weiter(START, { t: 'server', stand: server(mehr), erledigt: [] });

test('Kontopflicht: erste Lektion frei, danach Konto', () => {
  const nach1 = mach(START, fertig('konto'));
  assert.equal(mussKonto(START, 'nach_erster_lektion'), false);
  assert.equal(mussKonto({ ...START, angefangen: { lektion: 'konto', modus: 'lektion', plan: {}, i: 3 } }, 'nach_erster_lektion'), false);
  assert.equal(mussKonto(nach1, 'nach_erster_lektion'), true);
  assert.equal(mussKonto(nach1, 'aus'), false);
  assert.equal(mussKonto(nach1, 'nach_erstem_viertel'), false);
  assert.equal(mussKonto(mach(START, ...VIERTEL[0].gebaeude.map((g) => fertig(g.lektion))), 'nach_erstem_viertel'), true);
});
test('Angemeldete werden nie aufgehalten, nach dem Abmelden gilt die Pflicht', () => {
  const s = konto({ stufen: { filiale: 1 } });
  assert.equal(mussKonto(s, 'nach_erster_lektion'), false);
  assert.equal(mussKonto(weiter(s, { t: 'abgemeldet' }), 'nach_erster_lektion'), true);
  assert.equal(mussKonto(weiter(s, { t: 'abgemeldet' }), 'aus'), false);
});
test('freiwillige Einladung nur nach dem ersten Gebäude und dem ersten Viertel', () => {
  let s = START; const wann = [];
  for (const g of VIERTEL.slice(0, 2).flatMap((v) => v.gebaeude)) { s = mach(s, fertig(g.lektion)); if (ladeEin(s, g.id)) wann.push(g.id); }
  assert.deepEqual(wann, [VIERTEL[0].gebaeude[0].id, VIERTEL[0].gebaeude.at(-1).id]);
});
test('ohne Konto bleibt die Warteliste leer, mit Konto kommt jede Änderung genau einmal drauf', () => {
  assert.deepEqual(mach(START, fertig('konto'), { t: 'mix' }).warteliste, []);
  const s = mach(konto(), { t: 'antwort', frage: 'a/1', richtig: false }, { t: 'antwort', frage: 'a/1', richtig: true }, fertig('konto'), { t: 'mythos', id: 'm1', antwort: true }, { t: 'mythos', id: 'm1', antwort: true }, { t: 'mix' });
  assert.deepEqual(s.warteliste.map((e) => e.t), ['geschafft', 'mythos', 'mix']);
  assert.equal(s.warteliste[0].gerettet, 1); assert.equal(s.warteliste[2].gerettet, 0);
  assert.equal(new Set(s.warteliste.map((e) => e.id)).size, 3);
});
test('beim Abgleich verschwindet nichts, was während der Anfrage dazukam', () => {
  const s = mach(konto(), fertig('konto')), erstes = s.warteliste[0].id, weiterGelernt = mach(s, fertig('konto', 'wiederholung'));
  const z = weiter(weiterGelernt, { t: 'server', stand: server({ groschen: 40, stufen: { filiale: 1 } }), erledigt: [erstes] });
  assert.deepEqual([z.groschen, z.stufen.filiale, z.warteliste.length], [65, 2, 1]);
  const y = weiter(z, { t: 'server', stand: server({ groschen: 65, stufen: { filiale: 2 } }), erledigt: [z.warteliste[0].id] });
  assert.deepEqual([y.groschen, y.stufen.filiale, y.warteliste], [65, 2, []]);
});
test('zwei Konten auf einem Gerät mischen sich nie', () => {
  const s = mach(konto(), fertig('konto')), z = weiter(s, { t: 'server', stand: server({ id: 'andere' }), erledigt: [] });
  assert.deepEqual([z.konto, z.stufen, z.warteliste, z.wackler], ['andere', {}, [], []]);
});
test('Konto löschen: Stadt behalten oder alles weg', () => {
  const s = mach(konto(), fertig('konto'));
  assert.equal(weiter(s, { t: 'kontoGeloescht', behalten: true }).stufen.filiale, 1);
  assert.equal(weiter(s, { t: 'kontoGeloescht', behalten: true }).konto, null);
  assert.deepEqual(weiter(s, { t: 'kontoGeloescht', behalten: false }).stufen, {});
});
test('alte Spielstände ohne Konto-Felder laden weiter', () => {
  const { konto: k, warteliste, offen } = ergaenzt({ v: 1, groschen: 5, stufen: { filiale: 1 } });
  assert.deepEqual([k, warteliste, offen], [null, [], { rechnungen: 0, gerettet: 0 }]);
});
test('Avatar-Baukasten: App und Server kennen dieselben Teile', () => {
  const sql = readFileSync(new URL('../supabase/migrations/20261227100100_funktionen.sql', import.meta.url), 'utf8');
  assert.ok(Object.values(ANFANG).every((l) => l.length === 3));
  for (const [f, l] of [['hut', HUETE], ['gesicht', GESICHTER], ['farbe', FARBEN], ['grund', FARBEN]]) assert.ok(ANFANG[f].every((x) => l.includes(x)));
  for (const l of [FARBEN, GESICHTER, HUETE]) assert.ok(sql.includes(`in (${l.map((x) => `'${x}'`).join(', ')})`), l.join());
});
