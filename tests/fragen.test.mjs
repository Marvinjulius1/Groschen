import assert from 'node:assert/strict';
import test from 'node:test';
import { ausDemLexikon, beratungsArt, DemoDienst } from '@/ask/dienst';
import { BERATUNG, LEXIKON } from '@/content';

test('Frag Groschen kennt alle Wörter aus dem Lexikon', async () => {
  for (const b of LEXIKON) assert.equal(ausDemLexikon(`Was ist ${b.name}?`)?.name, b.name);
  const d = new DemoDienst();
  for (const f of ['Was ist ein ETF?', 'Was ist Inflation?', 'Was sind Aktien?']) assert.notEqual((await d.frage({ frage: f })).antwort, BERATUNG.unbekannt.antwort, f);
});
test('Fragen nach einem Rat landen nie im Lexikon', async () => {
  for (const f of ['Welchen ETF soll ich kaufen?', 'Lohnt sich Bitcoin jetzt?']) { assert.ok(beratungsArt(f)); assert.ok((await new DemoDienst().frage({ frage: f })).beratung); }
});
