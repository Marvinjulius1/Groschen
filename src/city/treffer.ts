/** Welches Haus sieht man an einer Stelle der Karte? So trifft ein Tipp auch Wahrzeichen, die weit über ihr Haus hinausragen. */
import { VIERTEL } from '@/content';
import type { Gebaeude } from '@/content/typen';
import { zeichneMitDach } from './haus';
import { ortVon, reiheVon, vonHintenNachVorn, zeichneSchwebendes, type Flaeche } from './zeichnen';
import { drin, vielecke } from './pfad';
import type { Punkt } from './stift';
import { SCHWEBT } from './wahrzeichen';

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
