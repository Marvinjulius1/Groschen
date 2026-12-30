/** Die Karte endet nie sichtbar: Boden liegt auch über und unter der Stadt, und vorn steht immer das erste Viertel. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { VIERTEL } from '@/content';
import { BAHNHOF, mitte, RAND, WELT, zeichneBoden } from '@/city/zeichnen';

test('die Wiese reicht oben und unten über die Stadt hinaus', () => {
  const y = zeichneBoden({}).flatMap((f) => [...f.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((x) => Number(x[2])));
  assert.ok(Math.min(...y) < -RAND && Math.max(...y) > WELT.h + RAND);
});
test('das erste Viertel liegt immer gleich weit vom unteren Rand, das letzte passt oben hinein', () => {
  assert.equal(WELT.h - mitte(0)[1], 148); assert.equal(WELT.h - BAHNHOF[1], 78); assert.ok(mitte(VIERTEL.length - 1)[1] >= 200);
});
