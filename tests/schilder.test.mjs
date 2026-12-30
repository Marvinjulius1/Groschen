/** Die Schilder stehen über den Vierteln. Kein Schild darf eine Sprechblase verdecken, auf keiner Handybreite. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VIERTEL } from '@/content';
import { wegVon } from '@/city/wege';
import { bahnhofSchild, mitte, reiheVon, schildY, welt, MARKT, WELT } from '@/city/zeichnen';

test('kein Schild verdeckt eine Sprechblase', () => {
  const treffer = [];
  for (const breite of [320, 390, 430]) {
    const m = breite / WELT.b, schilder = [...VIERTEL.map((v, k) => [v.name, reiheVon(k)]), ['Marktplatz', MARKT]].map(([name, r]) => {
      const w = (name.length * 7.7 + 20) / m, x = r % 2 === 1 ? WELT.b - 8 - w : 8; return { name, x0: x, x1: x + w, y0: schildY(r), y1: schildY(r) + 32 / m };
    });
    for (let n = 1; n <= 6; n++) { const [x, y] = bahnhofSchild(n), w = (7 * 7.7 + 42) / m / 2; schilder.push({ name: `Bahnhof ${n}`, x0: x - w, x1: x + w, y0: y - 32 / m, y1: y }); assert.ok(x + w < WELT.b, `Bahnhof ${n} bei ${breite}`); }
    VIERTEL.forEach((v, k) => v.gebaeude.forEach((g) => wegVon(k, g).forEach(([a, b], i) => {
      const [x, y] = welt(mitte(k), a, b);
      for (const s of schilder) if (x + 15 > s.x0 && x - 15 < s.x1 && y - 30 > s.y0 && y - 50 < s.y1) treffer.push(`${breite}: ${s.name} über ${g.id} ${i} (${Math.round(x)},${Math.round(y)})`);
    })));
  }
  assert.deepEqual(treffer, []);
});
