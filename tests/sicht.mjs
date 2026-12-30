/** Prüft, ob etwas in der Stadt hinter voll ausgebauten Häusern verschwindet. */
import { DEKO, VIERTEL } from '@/content';
import { ECKE, RASTER } from '@/city/stift';
import { MARKT, mitte, reiheVon, welt, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneMarkt } from '@/city/zeichnen';

/** Macht aus einem Pfad Vielecke. Kurven werden zu kurzen Strecken. */
function vielecke(d) {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g), aus = []; let i = 0, x = 0, y = 0, art = '', p = [];
  const n = () => Number(t[i++]), dazu = (a, b) => { x = a; y = b; p.push([x, y]); };
  while (i < t.length) {
    if (/[a-zA-Z]/.test(t[i])) art = t[i++];
    const r = art === art.toLowerCase() ? [x, y] : [0, 0];
    switch (art.toUpperCase()) {
      case 'M': if (p.length > 2) aus.push(p); p = []; dazu(n() + r[0], n() + r[1]); art = art === 'm' ? 'l' : 'L'; break;
      case 'L': dazu(n() + r[0], n() + r[1]); break;
      case 'H': dazu(n() + r[0], y); break;
      case 'V': dazu(x, n() + r[1]); break;
      case 'Q': { const [a, b, c, e, x0, y0] = [n() + r[0], n() + r[1], n() + r[0], n() + r[1], x, y]; for (let q = 0.25; q <= 1; q += 0.25) dazu((1 - q) ** 2 * x0 + 2 * q * (1 - q) * a + q * q * c, (1 - q) ** 2 * y0 + 2 * q * (1 - q) * b + q * q * e); break; }
      case 'C': { const [a, b, c, e, g, h, x0, y0] = [n() + r[0], n() + r[1], n() + r[0], n() + r[1], n() + r[0], n() + r[1], x, y]; for (let q = 0.25; q <= 1; q += 0.25) { const u = 1 - q; dazu(u ** 3 * x0 + 3 * u * u * q * a + 3 * u * q * q * c + q ** 3 * g, u ** 3 * y0 + 3 * u * u * q * b + 3 * u * q * q * e + q ** 3 * h); } break; }
      case 'A': { const rx = n(), ry = n(); n(); n(); n(); const dx = n(), dy = n(), cx = x + dx / 2, w = dx > 0 ? Math.PI : 0; for (let q = 1; q <= 8; q++) p.push([cx + rx * Math.cos(w + (q * Math.PI) / 8), y - (dx > 0 ? -1 : 1) * ry * Math.sin((q * Math.PI) / 8) * (dx > 0 ? -1 : 1) * (dx > 0 ? 1 : -1)]); x += dx; y += dy; break; }
      case 'Z': break;
      default: i++;
    }
  }
  if (p.length > 2) aus.push(p);
  return aus;
}
const drin = (p, a, b) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > b) !== (p[j][1] > b) && a < ((p[j][0] - p[i][0]) * (b - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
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
