import assert from 'node:assert/strict';
import test from 'node:test';
import { LEKTIONEN } from '@/content';
import { kredit, sozialabgaben, sparMonate, sparplan } from '@/tools/rechnen';

const nah = (a, b, d = 0.01) => assert.ok(Math.abs(a - b) <= d, `${a} statt ${b}`);
test('Sparziel', () => { assert.equal(sparMonate(1200, 100, 60), 19); assert.equal(sparMonate(100, 100, 5), 0); });
test('Sparplan ohne und mit Zinsen', () => {
  assert.equal(sparplan(50, 0, 10).ende, 6000);
  nah(sparplan(100, 12, 1).ende, (100 * 0.12) / (1.12 ** (1 / 12) - 1), 1e-6); // geschlossene Formel
});
test('Kredit: Restschuld ist nach der letzten Rate null', () => {
  const { rate } = kredit(3000, 7, 36), q = 1.07 ** (1 / 12);
  let rest = 3000; for (let i = 0; i < 36; i++) rest = rest * q - rate;
  nah(rest, 0, 1e-6); assert.equal(kredit(1200, 0, 12).rate, 100);
});
test('Sozialabgaben stimmen mit der Beispielabrechnung der Lektion überein', () => {
  const b = LEKTIONEN.find((l) => l.id === 'gehaltsabrechnung').beispielrechnung, r = sozialabgaben(b.brutto, false);
  for (const [n, k] of [['Krankenversicherung', 'kv'], ['Pflegeversicherung', 'pv'], ['Rentenversicherung', 'rv'], ['Arbeitslosenversicherung', 'av']]) nah(r.teile.find((t) => t[0] === n)[1], b[k]);
  nah(r.rest, b.netto);
});
