/** Prüft, ob etwas in der Stadt hinter voll ausgebauten Häusern verschwindet. */
import { DEKO, VIERTEL } from '@/content';
import { ECKE, RASTER } from '@/city/stift';
import { drin, vielecke } from '@/city/treffer';
import { MARKT, mitte, reiheVon, welt, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneMarkt } from '@/city/zeichnen';

const form = (fl) => fl.filter((f) => f.f && f.f !== 'none' && f.f !== 'schein' && !f.nurNachts && (f.o ?? 1) > 0.5).flatMap((f) => vielecke(f.d)).map((p) => ({ p, k: [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))] }));

const haeuser = VIERTEL.flatMap((v, k) => v.gebaeude.map((g) => ({ k, reihe: reiheVon(k), g, tiefe: (g.platz[0] + g.platz[1]) * RASTER + 2 * ECKE + 1.75,
  form: form([...zeichneGebaeude(k, g, 3), ...DEKO.filter((d) => d.haus === g.id).flatMap((d) => zeichneDach(k, g, 3, d.art, d.farbe))]) })));
const davor = [...haeuser, { reihe: MARKT, form: form(zeichneMarkt([true, true, true, true, true, true])) }, ...DEKO.filter((d) => !d.haus && d.art !== 'platz').map((d) => { const k = VIERTEL.findIndex((v) => v.id === d.viertel); return { reihe: reiheVon(k), form: form(zeichneDeko(k, d)) }; })];

const KOERPER = [[0, -3], [-4, -8], [4, -8], [0, -13], [-5, -17], [5, -17], [0, -23]], BLASE = [[0, -30], [-15, -37], [15, -37], [-15, -50], [15, -50], [0, -43]];
/** Wie viel von einer Person an der Stelle [x, y] von Viertel k ist zu sehen? 0 bis 1, dazu dieselbe Zahl für ihre Sprechblase. */
export function sicht(k, x, y) {
  const [a, b] = welt(mitte(k), x, y);
  const frei = ([i, j]) => !davor.some((h) => (h.reihe < reiheVon(k) || (h.k === k && h.tiefe > x + y)) && h.form.some(({ p, k: r }) => a + i >= r[0] && a + i <= r[1] && b + j >= r[2] && b + j <= r[3] && drin(p, a + i, b + j)));
  return { person: KOERPER.filter(frei).length / KOERPER.length, blase: BLASE.filter(frei).length / BLASE.length };
}
/** Steht [x, y] frei, also nicht in einem Haus von Viertel k? */
export const aufDemWeg = (k, x, y, rand = 0.12) => !VIERTEL[k].gebaeude.some((g) => { const w = (g.form === 'rund' ? 1.5 : 1.75) + 0.14 + rand, q = g.platz.map((p) => ECKE + p * RASTER); return x > q[0] - 0.14 - rand && x < q[0] + w && y > q[1] - 0.14 - rand && y < q[1] + w; });
