import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fragtNach, HOECHSTENS, plane, verschoben } from '@/state/erinnerung';
import { START, weiter as angewandt } from '@/state/regeln';

const um = (h, m = 0) => new Date(2027, 0, 30, h, m);
test('Erinnert ab heute, höchstens fünfmal und danach gar nicht mehr', () => {
  const p = plane('19:00', um(12), false, false);
  assert.equal(p.length, HOECHSTENS); assert.deepEqual(p.map((e) => e.am.getDate()), [30, 31, 1, 2, 3]);
  for (const e of p) { assert.equal(e.am.getHours(), 19); assert.equal(e.am.getMinutes(), 0); assert.ok(e.titel && e.text); }
});
test('Wer heute gelernt hat oder die Uhrzeit verpasst hat, hört heute nichts', () => {
  assert.equal(plane('19:00', um(12), true, false)[0].am.getDate(), 31);
  assert.equal(plane('19:00', um(19), false, false)[0].am.getDate(), 31);
  assert.equal(plane('19:00', um(18, 58), false, false)[0].am.getDate(), 30);
});
test('Ausgeschaltet oder unlesbar: keine Erinnerung', () => { for (const u of [null, undefined, '', '25:00', '7:30']) assert.deepEqual(plane(u, um(12), false, false), []); });
test('Mit fertiger Stadt geht es nicht mehr um Bauplätze', () => { for (const e of plane('08:00', um(7), false, true)) assert.doesNotMatch(e.titel + e.text, /Bauplatz|Haus|nächste Lektion/); });
test('Die Sprüche drängen nicht', () => { for (const f of [true, false]) for (let t = 1; t < 29; t++) for (const e of plane('08:00', new Date(2027, 1, t, 7), false, f)) assert.doesNotMatch(e.titel + e.text, /verlier|vergiss|letzte|schon wieder|Flamme|!/i); });
test('Uhrzeit verschieben, auch über Mitternacht', () => { assert.equal(verschoben('19:00', 15), '19:15'); assert.equal(verschoben('00:00', -15), '23:45'); assert.equal(verschoben('23:45', 15), '00:00'); });
test('Gefragt wird genau einmal, und die Uhrzeit bleibt auf dem Gerät', () => {
  const zwei = { ...START, flamme: { ...START.flamme, tage: 2 } };
  assert.equal(fragtNach(START), false); assert.equal(fragtNach(zwei), true);
  const nein = angewandt(zwei, { t: 'erinnerung' }); assert.equal(fragtNach(nein), false); assert.equal(nein.einstellungen.erinnerung, undefined);
  const ja = angewandt(zwei, { t: 'erinnerung', uhrzeit: '07:30' }); assert.equal(ja.einstellungen.erinnerung, '07:30');
  assert.equal(angewandt(ja, { t: 'erinnerung', uhrzeit: null }).einstellungen.erinnerung, null);
  assert.deepEqual(ja.warteliste, zwei.warteliste);
});
