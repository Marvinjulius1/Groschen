/** Welches Haus sieht man an einer Stelle der Karte? So trifft ein Tipp auch Wahrzeichen, die weit über ihr Haus hinausragen. */
import { VIERTEL } from '@/content';
import type { Gebaeude } from '@/content/typen';
import { zeichneMitDach } from './haus';
import { ortVon, reiheVon, vonHintenNachVorn, zeichneSchwebendes, type Flaeche } from './zeichnen';
import type { Punkt } from './stift';
import { SCHWEBT } from './wahrzeichen';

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
      case 'A': { const rx = n(), ry = n(); n(); n(); n(); const dx = n(), dy = n(), cx = x + dx / 2, w = dx > 0 ? Math.PI : 0; for (let q = 1; q <= 8; q++) p.push([cx + rx * Math.cos(w + (q * Math.PI) / 8), y - (dx > 0 ? -1 : 1) * ry * Math.sin((q * Math.PI) / 8) * (dx > 0 ? -1 : 1) * (dx > 0 ? 1 : -1)]); x += dx; y += dy; break; }
      case 'Z': break;
      default: i++;
    }
  }
  if (p.length > 2) aus.push(p);
  return aus;
}
/** Liegt [a, b] im Vieleck p? */
export const drin = (p: Punkt[], a: number, b: number) => { let r = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > b) !== (p[j][1] > b) && a < ((p[j][0] - p[i][0]) * (b - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) r = !r; return r; };

interface Form { p: Punkt[]; l: number; r: number; o: number; u: number }
/** Schatten, Lichtschein und reine Linien zählen nicht. */
const formen = (fl: Flaeche[]): Form[] => fl.filter((f) => f.f && f.f !== 'none' && f.f !== 'schein' && !f.nurNachts && (f.o ?? 1) > 0.2).flatMap((f) => vielecke(f.d)).map((p) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { p, l: Math.min(...xs), r: Math.max(...xs), o: Math.min(...ys), u: Math.max(...ys) };
});
const trifft = (fs: Form[], x: number, y: number) => fs.some((f) => x >= f.l && x <= f.r && y >= f.o && y <= f.u && drin(f.p, x, y));

/** Von vorn nach hinten. Was schwebt, liegt über allen Häusern seines Viertels. */
const REIHENFOLGE = VIERTEL.map((v, k) => ({ v, k })).sort((a, b) => reiheVon(a.k) - reiheVon(b.k))
  .flatMap(({ v, k }) => { const vorn = vonHintenNachVorn(v.gebaeude).reverse(); return [...vorn.filter((g) => SCHWEBT.includes(g.id)).map((g) => ({ g, k, hoch: true })), ...vorn.map((g) => ({ g, k, hoch: false }))]; });
/** So weit reicht ein Haus samt Wahrzeichen höchstens zur Seite und nach oben, damit nur Häuser in der Nähe gezeichnet werden. */
const SEITE = 90, OBEN = 230;
/** Finger sind ungenau: Trifft es genau dort nichts, zählt der nächste Umkreis. */
const UMKREIS = [[0, 0], ...[5, 9].flatMap((r) => Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4) * r, Math.sin((i * Math.PI) / 4) * r]))];

/** Liefert zu einem Punkt der Karte das vorderste Haus, das dort zu sehen ist. genau: ohne Umkreis, wenn darunter schon etwas anderes zum Antippen liegt. Gezeichnet wird erst beim ersten Tipp. */
export function sucheTreffer(stufen: Record<string, number>, deko: string[]) {
  const fertig = new Map<string, Form[]>();
  const form = (g: Gebaeude, k: number, hoch: boolean) => {
    const id = g.id + hoch; let f = fertig.get(id);
    if (!f) fertig.set(id, f = formen(hoch ? zeichneSchwebendes(k, g) : zeichneMitDach(k, g, stufen[g.id] ?? 0, deko, false)));
    return f;
  };
  return (x: number, y: number, genau = false): { g: Gebaeude; k: number } | undefined => {
    const nah = REIHENFOLGE.filter(({ g, k, hoch }) => { if (hoch && !(stufen[g.id] >= 3)) return false; const o = ortVon(k, g); return Math.abs(o.x - x) < SEITE && y < o.fuss + 24 && y > o.fuss - OBEN; });
    for (const [a, b] of genau ? UMKREIS.slice(0, 1) : UMKREIS) for (const { g, k, hoch } of nah) if (trifft(form(g, k, hoch), x + a, y + b)) return { g, k };
    return undefined;
  };
}
