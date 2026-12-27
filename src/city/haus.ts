import { DEKO, VIERTEL } from '@/content';
import type { Gebaeude } from '@/content/typen';
import { E, mitte, ortVon, zeichneDach, zeichneDeko, zeichneGebaeude, type Flaeche } from './zeichnen';

/** Ein Gebäude, wie es in der eigenen Stadt steht: mit seiner Stufe und der gekauften Deko auf dem Dach. */
export function zeichneMitDach(k: number, g: Gebaeude, stufe: number, deko: string[]): Flaeche[] {
  const dach = stufe > 0 ? DEKO.filter((d) => d.haus === g.id && deko.includes(d.id)) : [];
  return [...zeichneGebaeude(k, g, stufe), ...dach.flatMap((d) => zeichneDach(k, g, stufe, d.art, d.farbe))];
}
/** Steht rechts neben dem Gebäude am Straßenrand: ein Baum, am Ende eines Viertels eine Laterne. */
export function zeichneRand(k: number, g: Gebaeude, art: 'baum' | 'laterne'): Flaeche[] {
  const o = ortVon(k, g), [mx, my] = mitte(k), u = (o.x + 38 - mx) / E, v = (2 * (o.y + 9 - my)) / E;
  return zeichneDeko(k, { art, farbe: art === 'baum' ? 'gruen' : 'gelb', ort: [(u + v) / 2, (v - u) / 2] });
}
/** Das höchste Gebäude, ganz ausgebaut, vom Boden bis zum Dach in Weltpunkten. */
export const HOECHSTES = Math.max(...VIERTEL.flatMap((v, k) => v.gebaeude.map((g) => { const o = ortVon(k, g, 3); return o.fuss - o.y + o.hoehe; })));
