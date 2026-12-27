import assert from 'node:assert/strict';
import test from 'node:test';
import { fertigSpruch, spruch, SPRUECHE as S } from '@/lesson/sprueche';

test('Sprüche wiederholen sich erst, wenn alle dran waren', () => {
  for (const lage of ['richtig', 'gerechnet', 'falsch', 'nochmalRichtig']) {
    const n = S[lage].length, gesagt = Array.from({ length: n }, (_, i) => spruch(lage, i, 'x'));
    assert.equal(new Set(gesagt).size, n);
    assert.equal(spruch(lage, n, 'x'), gesagt[0]);
  }
});
test('Jeder Abschluss hat einen Satz', () => { for (const art of Object.keys(S.fertig)) for (const z of [0, 0.5, 0.999]) assert.ok(fertigSpruch(art, z)); });
