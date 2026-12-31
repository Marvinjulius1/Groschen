/** Ein Tipp auf die Karte öffnet das Haus, das man dort sieht, auch oben am Wahrzeichen. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VIERTEL } from '@/content';
import { vielecke } from '@/city/pfad';
import { stufenbilder } from '@/city/haus';
import { sucheTreffer } from '@/city/treffer';
import { ortVon, zeichneGebaeude } from '@/city/zeichnen';

const HAEUSER = VIERTEL.flatMap((v, k) => v.gebaeude.map((g) => ({ g, k }))), stufen = (n) => Object.fromEntries(HAEUSER.map(({ g }) => [g.id, n]));
test('jedes Wahrzeichen ist zu treffen, wenn das Haus allein steht', () => {
  for (const { g, k } of HAEUSER) {
    const o = ortVon(k, g, 3), t = sucheTreffer({ [g.id]: 3 }, []);
    const oben = zeichneGebaeude(k, g, 3).filter((f) => f.f && !['none', 'schein'].includes(f.f) && !f.nurNachts && (f.o ?? 1) > 0.5).flatMap((f) => vielecke(f.d))
      .map((p) => [p.reduce((a, q) => a + q[0], 0) / p.length, p.reduce((a, q) => a + q[1], 0) / p.length]).filter(([, y]) => y < o.fuss - o.hoehe - 16);
    for (const [x, y] of oben) assert.ok(t(x, y), `${g.id} bei ${x.toFixed()}/${y.toFixed()}`);
    const [x, y] = oben.sort((a, b) => a[1] - b[1])[0] ?? [o.x, o.fuss - 20];
    assert.equal(t(x, y).g.id, g.id);
  }
});
test('jedes Haus bleibt auf jeder Stufe gut zu treffen, auch hinter hohen Wahrzeichen', () => {
  for (const n of [0, 1, 2, 3]) {
    const t = sucheTreffer(stufen(n), []), frei = {};
    for (const { g, k } of HAEUSER) { const o = ortVon(k, g, n); for (let x = o.x - 23; x < o.x + 23; x += 4) for (let y = o.fuss - Math.max(44, o.hoehe + 16); y < o.fuss; y += 4) if (t(x, y)?.g.id === g.id) frei[g.id] = (frei[g.id] ?? 0) + 16; }
    for (const { g } of HAEUSER) assert.ok(frei[g.id] >= 700, `${g.id}, Stufe ${n}: ${frei[g.id]}`);
  }
});
test('auf der leeren Wiese trifft man nichts', () => assert.equal(sucheTreffer(stufen(3), [])(4, 4), undefined));
test('die Vorschau zeigt jedes Haus ganz, und nichts ragt unmöglich weit hinaus', () => {
  for (const { g } of HAEUSER) {
    const { box: [x, y, b, h], bilder } = stufenbilder(g);
    assert.ok(b >= 88 && b < 135 && h < 290, `${g.id}: ${b.toFixed()} x ${h.toFixed()}`);
    for (const p of bilder.flat().filter((f) => f.f && !['none', 'schein'].includes(f.f) && !f.nurNachts).flatMap((f) => vielecke(f.d)).flat()) assert.ok(p[0] >= x && p[0] <= x + b && p[1] >= y && p[1] <= y + h, g.id);
  }
});
