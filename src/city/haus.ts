import { DEKO, VIERTEL } from '@/content';
import type { Deko, Farbname, Gebaeude } from '@/content/typen';
import { ECKE, GRUND, misch, RASTER, Stift, type Punkt } from './stift';
import { ausmasse } from './pfad';
import type { BahnhofBau } from '@/state/bahnhof';
import { BAHNHOF, GLEIS, welt, zeichneBahnhof, zeichneGleis, zeichneZug, E, mitte, ortVon, zeichneBoden, zeichneDach, zeichneDeko, zeichneDing, zeichneGebaeude, zeichneMarkt, zeichnePracht, zeichneStrasse, GROSS, MARKT, vonHintenNachVorn, type Flaeche } from './zeichnen';

/** Ein Gebäude, wie es in der eigenen Stadt steht: mit seiner Stufe und der gekauften Deko auf dem Dach. */
export function zeichneMitDach(k: number, g: Gebaeude, stufe: number, deko: string[], mitSchwebenden = true): Flaeche[] {
  const dach = stufe > 0 ? DEKO.filter((d) => d.haus === g.id && deko.includes(d.id)) : [];
  return [...zeichneGebaeude(k, g, stufe, dach.some((d) => d.art !== 'fahne'), mitSchwebenden, deko.includes(`leucht-${VIERTEL[k].id}`)), ...dach.flatMap((d) => zeichneDach(k, g, stufe, d.art, d.farbe))];
}
/** Prachtviertel: Jedes Haus steht auf der höchsten Stufe. */
export const istPracht = (gs: Gebaeude[], stufen: Record<string, number>) => gs.every((g) => stufen[g.id] >= 3);
/** Gerüst um einen Bauplatz: Stangen und Bretter an den beiden Seiten, die man sieht. */
export function zeichneGeruest(k: number, g: Gebaeude): Flaeche[] {
  const s = new Stift(mitte(k)), w = g.form === 'rund' ? 1.5 : 1.75, x = ECKE + g.platz[0] * RASTER - 0.14, y = ECKE + g.platz[1] * RASTER - 0.14, b = w + 0.28, h = Math.min(g.hoehe, 2.6) + 0.35;
  const stange = (p: [number, number, number], q: [number, number, number], sw = 1.7, c = '#7d8b98') => s.aus.push({ d: `M${s.p(...p)}L${s.p(...q)}`, s: c, sw });
  const eben = Array.from({ length: Math.max(1, Math.floor(h / 0.75)) }, (_, i) => ((i + 1) * h) / Math.max(1, Math.floor(h / 0.75)) - 0.25);
  for (const z of eben) { stange([x, y + b, z], [x + b, y + b, z], 3.6, '#e3a54a'); stange([x + b, y, z], [x + b, y + b, z], 3.6, '#c98a35'); }
  stange([x, y + b, 0], [x + b, y + b, h * 0.8], 1.2); stange([x + b, y + b, 0], [x + b, y, h * 0.8], 1.2);
  for (const q of [0, 0.5, 1]) { stange([x + b * q, y + b, 0], [x + b * q, y + b, h]); if (q < 1) stange([x + b, y + b * q, 0], [x + b, y + b * q, h]); }
  return s.aus;
}
type Klein = 'busch' | 'hecke' | 'blumen' | 'hydrant' | 'briefkasten' | 'tauben' | 'schild';
/** Kleinkram am Straßenrand, um den Punkt [a, b] gezeichnet. */
function zeichneKlein(art: Klein, [a, b]: Punkt, c: string): Flaeche[] {
  const aus: Flaeche[] = [], kreis = (x: number, y: number, r: number, f: string, ry = r) => aus.push({ d: `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`, f }), strich = (d: string, s: string, sw: number) => aus.push({ d, s, sw });
  const boden = (r: number) => aus.push({ d: `M${a - r} ${b}a${r} ${r * 0.38} 0 1 0 ${2 * r} 0a${r} ${r * 0.38} 0 1 0 ${-2 * r} 0Z`, f: '#0b5a33', o: 0.14 });
  if (art === 'busch') { boden(11); kreis(a - 6, b - 4.5, 5.5, '#179a57'); kreis(a + 6, b - 4.5, 5.5, '#179a57'); kreis(a, b - 7, 7, '#1fb267'); kreis(a - 2, b - 9.5, 3.4, '#5fce93'); for (const [i, j] of [[-6, -6], [3, -5], [7, -7]]) kreis(a + i, b + j, 1.4, c); }
  if (art === 'hecke') { boden(16); strich(`M${a - 11} ${b - 5}H${a + 11}`, '#179a57', 10); strich(`M${a - 11} ${b - 8}H${a + 11}`, '#1fb267', 6); }
  if (art === 'blumen') for (const [i, j, f] of [[-7, 0, c], [-2, 2.5, '#ffffff'], [3, 0, c], [8, 2, '#ffc800'], [0.5, -3, '#ffc800']] as const) { strich(`M${a + i} ${b + j}v-5`, '#1f8a4d', 1.5); kreis(a + i, b + j - 6.5, 2.5, f); kreis(a + i, b + j - 6.5, 0.9, misch(f, '#8a4b12', 0.5)); }
  if (art === 'hydrant') { boden(5); strich(`M${a} ${b - 2}V${b - 10}`, '#ff5c49', 6.4); strich(`M${a - 5} ${b - 8}H${a + 5}`, '#e0402f', 3.6); kreis(a, b - 13, 3, '#e0402f'); }
  if (art === 'briefkasten') { boden(6); strich(`M${a} ${b}V${b - 9}`, '#5a6472', 2.4); aus.push({ d: `M${a - 5.5} ${b - 8}v-9q0 -3 3 -3h5q3 0 3 3v9Z`, f: '#ffc800', s: '#ffc800', sw: 1.4 }); strich(`M${a - 2.6} ${b - 15}h5.2`, '#1b2333', 1.7); }
  if (art === 'tauben') for (const [i, j, r] of [[-7, 1, 1], [4, -1, -1], [10, 3, 1]]) { aus.push({ d: `M${a + i - 4 * r} ${b + j - 1.4}L${a + i - 7 * r} ${b + j - 3.4}`, s: '#7d8b98', sw: 2.2 }); strich(`M${a + i - 2 * r} ${b + j - 2.6}h${3.4 * r}`, '#9aa8b4', 4.4); kreis(a + i + 3 * r, b + j - 6, 2, '#7d8b98'); strich(`M${a + i + 5 * r} ${b + j - 6}h${1.2 * r}`, '#ffc800', 1.2); }
  if (art === 'schild') { strich(`M${a} ${b}V${b - 17}`, '#8a96a0', 1.9); aus.push({ d: `M${a - 5.5} ${b - 27}h11v11h-11Z`, f: '#0a55f5', s: '#ffffff', sw: 1.4 }); strich(`M${a - 1.6} ${b - 18.4}v-6h2q2 0 2 1.7t-2 1.7h-2`, '#ffffff', 1.5); }
  return aus;
}
/** Was neben und vor den Häusern der Übersicht steht. Es wiederholt sich erst nach 12 Häusern und rückt je Viertel weiter. */
const RAND: [Deko['art'] | Klein, Farbname][][] = [
  [['baum', 'gruen'], ['katze', 'koralle']], [['laterne', 'gelb'], ['busch', 'rosa']], [['baum', 'rosa'], ['hydrant', 'koralle']], [['busch', 'gelb'], ['hund', 'gelb']],
  [['laterne', 'gelb'], ['blumen', 'rosa']], [['baum', 'gruen'], ['bank', 'blau']], [['schild', 'blau'], ['tauben', 'blau']], [['baum', 'gruen'], ['briefkasten', 'gelb']],
  [['laterne', 'gelb'], ['hecke', 'gruen']], [['baum', 'gelb'], ['hund', 'koralle']], [['busch', 'koralle'], ['blumen', 'koralle']], [['laterne', 'gelb'], ['katze', 'blau']],
];
/** hinten: rechts neben dem Haus am Gehweg. vorn: davor auf dem Rasen. */
export function zeichneRand(k: number, g: Gebaeude, i: number): { hinten: Flaeche[]; vorn: Flaeche[] } {
  const o = ortVon(k, g), [mx, my] = mitte(k), [h, v] = RAND[(i + k * 2) % RAND.length];
  const setze = ([art, farbe]: [Deko['art'] | Klein, Farbname], dx: number, dy: number) => {
    const a = o.x + dx, b = o.fuss + dy, u = (a - mx) / E, w = (2 * (b - my)) / E;
    return KLEIN.includes(art) ? zeichneKlein(art as Klein, [a, b], GRUND[farbe]) : zeichneDing(mitte(k), { art: art as Deko['art'], farbe, ort: [(u + w) / 2, (w - u) / 2] });
  };
  return { hinten: setze(h, 40, -7), vorn: setze(v, i % 2 ? -22 : 20, 7) };
}
const KLEIN: string[] = ['busch', 'hecke', 'blumen', 'hydrant', 'briefkasten', 'tauben', 'schild'];
/** Die ganze Stadt in einem Stück, ohne Bewegung. Für das Bild zum Teilen. */
export function zeichneStadt(stufen: Record<string, number>, deko: string[], bahnhof: BahnhofBau): { boden: Flaeche[]; stadt: Flaeche[] } {
  const da = DEKO.filter((d) => deko.includes(d.id));
  const boden = zeichneBoden(Object.fromEntries(da.filter((d) => d.art === 'platz').map((d) => [d.viertel, GRUND[d.farbe]])), da.filter((d) => GROSS.includes(d.art)).map((d) => d.viertel));
  const stadt = VIERTEL.map((v, k) => [
    ...(istPracht(v.gebaeude, stufen) ? zeichnePracht(k) : []),
    ...vonHintenNachVorn(v.gebaeude).flatMap((g) => zeichneMitDach(k, g, stufen[g.id] ?? 0, deko)),
    ...da.filter((d) => d.viertel === v.id && !d.haus).sort((a, b) => a.ort[0] + a.ort[1] - b.ort[0] - b.ort[1]).flatMap((d) => zeichneDeko(k, d)),
    ...zeichneStrasse(k, v.gebaeude.every((g) => stufen[g.id] > 0), istPracht(v.gebaeude, stufen)),
  ]);
  stadt.splice(MARKT, 0, zeichneMarkt(VIERTEL.map((v) => v.gebaeude.some((g) => stufen[g.id] > 0))));
  return { boden, stadt: [...stadt.reverse().flat(), ...zeichneGleis(), ...zeichneBahnhof(bahnhof), ...zeichneZug(bahnhof.zug, welt(BAHNHOF, GLEIS, 1))] };
}
/** So hoch ist ein Gebäude samt Wahrzeichen, vom Boden in Weltpunkten. Groschen landet beim Hüpfen genau darauf. */
export function gipfel(k: number, g: Gebaeude, stufe: number, mitSchwebenden = false): number {
  const ys = zeichneGebaeude(k, g, stufe, false, mitSchwebenden).filter((f) => !f.nurNachts).flatMap((f) => [...f.d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((x) => Number(x[2])));
  return ortVon(k, g, stufe).fuss - Math.min(...ys);
}
/** Das höchste Gebäude, ganz ausgebaut, mit allem, was darüber schwebt. */
export const HOECHSTES = Math.max(...VIERTEL.flatMap((v, k) => v.gebaeude.map((g) => gipfel(k, g, 3, true))));
/** Ein Gebäude auf allen drei Stufen, im selben Ausschnitt. Auch Ballons, Masten und Kräne sind ganz zu sehen. */
export function stufenbilder(g: Gebaeude) {
  const k = VIERTEL.findIndex((v) => v.gebaeude.some((x) => x.id === g.id)), o = ortVon(k, g, 3), bilder = [1, 2, 3].map((s) => zeichneGebaeude(k, g, s)), a = ausmasse(bilder.flat());
  const halb = Math.max(44, o.x - a.l + 2, a.r - o.x + 2), oben = a.o - 4, unten = Math.max(o.fuss + 6, a.u + 2);
  return { box: [o.x - halb, oben, 2 * halb, unten - oben] as const, bilder };
}
