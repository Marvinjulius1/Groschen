import { AUSBAU, kommtDazu } from '@/city/ausbau';
import { WAHRZEICHEN } from '@/city/wahrzeichen';
import { istPracht } from '@/city/haus';
import assert from 'node:assert/strict';
import test from 'node:test';
import { DEKO, GEBAEUDE, VIERTEL } from '@/content';
import { hatBesonderes } from '@/city/besonders';
import { beleuchtet, DREHT, GROSS, zeichneAuto, zeichneBoden, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneMarkt, zeichneRad, zeichneStrasse, wuchs } from '@/city/zeichnen';
import { wegVon } from '@/city/wege';
import { bisWechsel, istNacht, jahreszeit } from '@/city/zeit';
import { ergaenzt, START, weiter } from '@/state/regeln';
import { aufDemWeg, sicht } from './sicht.mjs';

const um = (h, m = 0, s = 0) => new Date(2026, 11, 27, h, m, s);
test('Tag ist von 8:00 bis 17:59 Uhr', () => {
  for (const [h, m, soll] of [[0, 0, true], [7, 59, true], [8, 0, false], [12, 0, false], [17, 59, false], [18, 0, true], [23, 59, true]]) assert.equal(istNacht(um(h, m)), soll, `${h}:${m}`);
});
test('der nächste Wechsel wird genau getroffen, auch über Mitternacht', () => {
  for (const d of [um(7, 59, 30), um(8), um(17, 30), um(18), um(23, 15)]) {
    const w = new Date(d.getTime() + bisWechsel(d));
    assert.equal(istNacht(w), !istNacht(d)); assert.equal(istNacht(new Date(w - 1000)), istNacht(d));
  }
});
test('Jahreszeiten', () => assert.deepEqual([0, 3, 6, 9, 11].map((m) => jahreszeit(new Date(2026, m, 15))), ['winter', 'fruehling', 'sommer', 'herbst', 'winter']));

const alles = () => [...zeichneBoden({}, ['bank']), ...VIERTEL.flatMap((v, k) => [...v.gebaeude.flatMap((g) => [0, 1, 2, 3].flatMap((s) => zeichneGebaeude(k, g, s))), ...zeichneStrasse(k, true)]),
  ...DEKO.flatMap((d) => { const k = VIERTEL.findIndex((v) => v.id === d.viertel); return d.haus ? zeichneDach(k, GEBAEUDE.find((g) => g.id === d.haus), 3, d.art, d.farbe) : zeichneDeko(k, d); }),
  ...Object.keys(DREHT).flatMap((a) => zeichneRad(a, 'koralle')), ...zeichneAuto('x', 1, 'blau', true), ...zeichneAuto('y', -1, 'gelb', false)];
test('jede Zeichnung ist bei Tag und Nacht gültig', () => {
  for (const nacht of [false, true]) for (const f of beleuchtet(alles(), nacht)) {
    assert.doesNotMatch(f.d, /NaN|undefined|Infinity/);
    for (const c of [f.f, f.s]) if (c) assert.match(c, /^(#[0-9a-f]{6}|none|schein)$/i);
  }
});
test('jedes Gebäude hat eigene Merkmale', () => assert.deepEqual(GEBAEUDE.filter((g) => !hatBesonderes(g.id)).map((g) => g.id), []));
test('jedes Gebäude wächst mit jeder Stufe sichtbar, Läden und Säulenhäuser auch in die Breite', () => {
  for (const g of GEBAEUDE) {
    const [a, b, c] = [1, 2, 3].map((s) => wuchs(g, s));
    assert.ok(b.z - a.z >= 0.55 && c.z - b.z >= 0.55, g.id); assert.ok(c.z - a.z < 1.7, g.id);
    assert.equal(b.d > a.d && c.d > b.d, ['laden', 'saeulen'].includes(g.form), g.id);
  }
});
test('jedes Gebäude hat einen Ausbauplan und bekommt mit jeder Stufe etwas dazu', () => {
  for (const plan of [AUSBAU, WAHRZEICHEN]) assert.deepEqual(Object.keys(plan).sort(), GEBAEUDE.map((g) => g.id).sort());
  assert.equal(new Set(Object.values(WAHRZEICHEN).map((w) => w.name)).size, GEBAEUDE.length);
  for (const [k, v] of VIERTEL.entries()) for (const g of v.gebaeude) {
    const n = [1, 2, 3].map((s) => zeichneGebaeude(k, g, s).length);
    assert.ok(n[1] > n[0] && n[2] > n[0], `${g.id}: ${n}`); assert.ok(n[2] < 360, `${g.id}: zu viele Formen (${n[2]})`);
    assert.notEqual(kommtDazu(g, 2), kommtDazu(g, 3), g.id);
  }
});
test('Prachtviertel: erst wenn alle Häuser auf Stufe 3 stehen', () => {
  const gs = VIERTEL[0].gebaeude, s = Object.fromEntries(gs.map((g) => [g.id, 3]));
  assert.ok(istPracht(gs, s)); assert.ok(!istPracht(gs, { ...s, [gs[0].id]: 2 })); assert.ok(!istPracht(gs, {}));
});
test('Lampen sind am Tag aus, nachts brennt Licht nur in gebauten Häusern', () => {
  assert.ok(!beleuchtet(alles(), false).some((f) => f.f === 'schein'));
  const licht = (s) => zeichneGebaeude(1, VIERTEL[1].gebaeude[0], s).filter((f) => f.licht).length;
  assert.equal(licht(0), 0); assert.ok(licht(1) > 0);
});
test('jede Deko ist sichtbar gezeichnet, große gibt es je Viertel höchstens einmal', () => {
  for (const d of DEKO) if (d.art !== 'platz' && !d.haus) assert.ok(zeichneDeko(0, d).length, d.id);
  for (const v of VIERTEL) assert.ok(DEKO.filter((d) => d.viertel === v.id && GROSS.includes(d.art)).length <= 1);
});
test('Aussehen: Standard ist wie das Handy, alte Stände und Neustart behalten die Wahl', () => {
  assert.equal(ergaenzt({ einstellungen: { ton: false } }).einstellungen.aussehen, 'auto');
  const s = weiter(START, { t: 'aussehen', wert: 'dunkel' });
  assert.equal(s.einstellungen.aussehen, 'dunkel'); assert.equal(weiter(s, { t: 'neustart' }).einstellungen.aussehen, 'dunkel');
});
test('niemand verschwindet hinter voll ausgebauten Häusern, auch nicht unterwegs', () => {
  for (const [k, v] of VIERTEL.entries()) for (const g of v.gebaeude) {
    const [start, ...ziele] = wegVon(k, g);
    for (const ziel of ziele) for (let t = 0; t <= 1; t += 0.125) {
      const x = start[0] + (ziel[0] - start[0]) * t, y = start[1] + (ziel[1] - start[1]) * t, s = sicht(k, x, y), wo = `${v.name}, ${g.name} bei ${x.toFixed(1)}/${y.toFixed(1)}`;
      assert.ok(s.person > 0.85, `${wo}: Person verdeckt (${s.person})`); assert.equal(s.blase, 1, `${wo}: Sprechblase verdeckt`); assert.ok(aufDemWeg(k, x, y), `${wo}: läuft durch ein Haus`);
    }
  }
});
test('auf dem Marktplatz kommt je begonnenem Viertel ein Stand dazu', () => {
  const n = (a) => zeichneMarkt(VIERTEL.map((_, i) => i < a)).length;
  for (let i = 0; i < 6; i++) assert.ok(n(i + 1) > n(i));
});
