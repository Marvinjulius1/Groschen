/** Rechnen mit gezeichneten Flächen: Vielecke, Treffer und Ausmaße. */
import type { Flaeche, Punkt } from './stift';

/** Macht aus einem Pfad Vielecke. Kurven werden zu kurzen Strecken. */
export function vielecke(d: string): Punkt[][] {
  const t = d.match(/[a-zA-Z]|-?\d*\.?\d+/g) ?? [], aus: Punkt[][] = []; let i = 0, x = 0, y = 0, art = '', p: Punkt[] = [];
  const n = () => Number(t[i++]), dazu = (a: number, b: number) => { x = a; y = b; p.push([x, y]); };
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
      case 'A': { const rx = n(), ry = n(); n(); n(); n(); const dx = n() + r[0] - x, dy = n() + r[1] - y, cx = x + dx / 2, w = dx > 0 ? Math.PI : 0; for (let q = 1; q <= 8; q++) p.push([cx + rx * Math.cos(w + (q * Math.PI) / 8), y - (dx > 0 ? -1 : 1) * ry * Math.sin((q * Math.PI) / 8) * (dx > 0 ? -1 : 1) * (dx > 0 ? 1 : -1)]); x += dx; y += dy; break; }
      case 'Z': break;
      default: i++;
    }
  }
  if (p.length > 2) aus.push(p);
  return aus;
}
/** Liegt [a, b] im Vieleck p? */
export const drin = (p: Punkt[], a: number, b: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > b) !== (p[j][1] > b) && a < ((p[j][0] - p[i][0]) * (b - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };
/** Wie weit reicht eine Zeichnung? Mit Rundungen und Strichbreite, ohne Lichtschein. */
export function ausmasse(fl: Flaeche[]) {
  const a = { l: Infinity, r: -Infinity, o: Infinity, u: -Infinity };
  for (const f of fl) {
    if (f.f === 'schein' || f.nurNachts) continue;
    const h = f.s ? (f.sw ?? 1) / 2 : 0, ecken = [...f.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m): Punkt => [Number(m[1]), Number(m[2])]);
    for (const [x, y] of [...ecken, ...vielecke(f.d).flat()]) { a.l = Math.min(a.l, x - h); a.r = Math.max(a.r, x + h); a.o = Math.min(a.o, y - h); a.u = Math.max(a.u, y + h); }
  }
  return a;
}
