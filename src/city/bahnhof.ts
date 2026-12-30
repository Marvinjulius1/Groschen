/** Der eigene Bahnhof in sechs Stufen, mit Schmuck auf dem Vorplatz. x: zum Gleis hin, y: am Gleis entlang nach vorn. */
import type { BahnhofBau } from '@/state/bahnhof';
import { GRUND, material, misch, reihenmitte, Stift, TON, VORN, welt, type Flaeche, type Material, type Punkt } from './stift';
import { eben, zeichneDing } from './zeichnen';

/** GLEIS: So weit liegt das Gleis vom Bahnhof weg. */
export const BAHNHOF: Punkt = [reihenmitte(-1)[0] + 51, VORN + 70], GLEIS = 1.42;
/** So hoch ragt der Bahnhof je Stufe über seinen Standpunkt, in Punkten der Karte. */
export const BAHNHOF_HOCH = [46, 50, 66, 88, 100, 128];
/** Mitte und Unterkante des Schildes. Bei den großen Bahnhöfen hängt es über der Halle links vom Turm, sonst läge es über den Leuten dahinter. */
export const bahnhofSchild = (stufe: number): Punkt => (stufe >= 4 ? [BAHNHOF[0] - 48, BAHNHOF[1] - 78] : [BAHNHOF[0], BAHNHOF[1] - BAHNHOF_HOCH[stufe - 1] - 6]);
export const ANFANG_BAU: BahnhofBau = { stufe: 1, dach: '#ff5c49', zug: GRUND.blau, schmuck: [] };
const GLAS = misch(GRUND.blau, '#ffffff', 0.58), GLAS_HELL = misch(GRUND.blau, '#ffffff', 0.8), DUNKEL = '#111318';

/** Das Gleis kommt von rechts und läuft vorn aus der Stadt hinaus. */
export function zeichneGleis(m: Punkt = BAHNHOF): Flaeche[] {
  const s = new Stift(m);
  eben(s, GLEIS - 0.46, -6, 0.92, 28, 0.02, '#cfd6da');
  for (let y = -5.8; y < 21.8; y += 0.42) eben(s, GLEIS - 0.36, y, 0.72, 0.15, 0.01, '#a5835f');
  for (const q of [-0.23, 0.17]) s.flaeche([[GLEIS + q, -6, 0.03], [GLEIS + q + 0.07, -6, 0.03], [GLEIS + q + 0.07, 22, 0.03], [GLEIS + q, 22, 0.03]], '#6d7882');
  return s.aus;
}
/** Bahnhof auf der Karte. platz: mit Vorplatz und Bahnsteig, sonst nur das Haus. */
export function zeichneBahnhof(b: BahnhofBau, m: Punkt = BAHNHOF): Flaeche[] {
  const s = new Stift(m), dach = material(b.dach), gross = b.stufe >= 4, vorn = b.schmuck.length || b.stufe > 1 ? 5.4 : 2.4;
  eben(s, -3.9, -2.3, 4.9, 2.3 + vorn, 0.5, '#f4fbf6');
  if (b.stufe >= 3) s.kreis(...welt(m, -1.35, 4.2), 27, '#ecdcc2', {}, 13.5);
  // Bahnsteig mit gelber Kante
  s.koerper(0.02, -2.3, 0, 0.9, gross ? 6.6 : 4.6, 0.12, TON, 0.08);
  s.flaeche([[0.78, -2.25, 0.121], [0.84, -2.25, 0.121], [0.84, gross ? 4.2 : 2.2, 0.121], [0.78, gross ? 4.2 : 2.2, 0.121]], '#ffc800');
  if (b.schmuck.includes('bf-teppich')) { eben(s, -1.75, 2.35, 0.8, 1.5, 0.02, '#ff5c49', 0.02); eben(s, -1.66, 2.35, 0.62, 1.5, 0.02, '#ff7a69', 0.025); }
  if (b.schmuck.includes('bf-strahler')) for (const [q, x] of [[-1, -3.2], [1, -0.4]]) { // Lichtfinger am Nachthimmel
    const [u, v] = welt(m, x, -1.2, 2.2); s.aus.push({ d: `M${u - 2} ${v}L${u + q * 34 - 13} ${v - 120}H${u + q * 34 + 13}L${u + 2} ${v}Z`, f: '#fff3c9', o: 0.16, nurNachts: true });
  }
  HAUS[Math.min(6, Math.max(1, b.stufe)) - 1](s, dach);
  if (b.schmuck.includes('bf-strahler')) for (const x of [-2.2, -0.8]) s.koerper(x - 0.14, 2.42, 0, 0.28, 0.28, 0.3, material('#3a424d'), 0.139);
  if (b.schmuck.includes('bf-neon')) { // Leuchtmünze über der Halle
    const [u, v] = welt(m, -1.35, 2.2, 2.55);
    s.schein(u, v, 26, 26, 0.9); s.aus.push({ d: `M${u - 5} ${v + 8}V${v + 16}M${u + 5} ${v + 8}V${v + 16}`, s: '#3a424d', sw: 1.6 });
    s.kreis(u + 1.6, v, 10, '#e88700', { licht: '#E88700' }); s.kreis(u, v, 10, '#ffc800', { licht: '#FFE27A' });
    s.aus.push({ d: `M${u - 3.4} ${v - 3}V${v + 0.6}M${u + 3.4} ${v - 3}V${v + 0.6}`, s: DUNKEL, sw: 2.2, licht: DUNKEL }, { d: `M${u - 3.4} ${v + 3.6}Q${u} ${v + 6.6} ${u + 3.4} ${v + 3.6}`, s: DUNKEL, sw: 1.6, licht: DUNKEL });
  }
  s.lampe(0.4, 2.05); s.lampe(-3.2, 2.2); if (gross) s.lampe(0.4, 4.05);
  s.aus.push(...schmuck(m, b));
  return s.aus;
}
function uhr(s: Stift, x: number, y: number, z: number, r = 4.6) {
  const [u, v] = welt(s.mitte, x, y, z);
  s.kreis(u, v, r + 1.3, DUNKEL, {}, (r + 1.3) * 1.12); s.kreis(u, v, r, '#ffffff', { licht: '#FFF3C9' }, r * 1.14);
  s.aus.push({ d: `M${u} ${v - r * 0.65}V${v}L${u + r * 0.48} ${v + r * 0.24}`, s: DUNKEL, sw: 1.2 });
}
function turm(s: Stift, x: number, y: number, w: number, h: number, dach: Material, r = 4) {
  s.koerper(x, y, 0, w, w, h, TON, 0.1);
  s.fenster('r', x + w, [y + w / 2 - 0.1], [h - 1.75], 0.2, 0.4, GLAS, true);
  s.koerper(x - 0.1, y - 0.1, h, w + 0.2, w + 0.2, 0.18, dach, 0.12);
  s.koerper(x + 0.12, y + 0.12, h + 0.18, w - 0.24, w - 0.24, 0.26, dach, 0.12);
  uhr(s, x + w, y + w / 2, h - 0.62, r);
}
/** Flügel mit flachem Dach und Fenstern. */
function fluegel(s: Stift, x: number, y: number, w: number, d: number, h: number, dach: Material, etagen: number) {
  s.koerper(x, y, 0, w, d, h, TON, 0.1);
  const z = Array.from({ length: etagen }, (_, i) => 0.22 + i * 0.62);
  s.fenster('r', x + w, Array.from({ length: Math.floor((d - 0.3) / 0.56) }, (_, i) => y + 0.25 + i * 0.56), z, 0.28, 0.4, GLAS, true);
  s.fenster('l', y + d, Array.from({ length: Math.floor((w - 0.25) / 0.52) }, (_, i) => x + 0.22 + i * 0.52), z, 0.26, 0.4, GLAS_HELL, true);
  s.koerper(x - 0.1, y - 0.1, h, w + 0.2, d + 0.2, 0.17, dach, 0.12);
}
/** Bahnhofshalle mit rundem Glasdach. Vorn ein großes Fenster. */
function halle(s: Stift, x: number, y: number, w: number, d: number, z: number, dach: Material) {
  const r = w / 2, m = x + r, hoch = r * 0.98, punkt = (g: number, yy: number, k = 1): [number, number, number] => [m + r * k * Math.cos((g * Math.PI) / 180), yy, z + hoch * k * Math.sin((g * Math.PI) / 180)];
  s.koerper(x, y, 0, w, d, z, TON, 0.05);
  s.fenster('r', x + w, Array.from({ length: Math.floor((d - 0.3) / 0.6) }, (_, i) => y + 0.28 + i * 0.6), [0.24], 0.32, z - 0.42, GLAS, true);
  const n = 12;
  for (let i = n - 1; i >= 0; i--) { // hinten zuerst
    const a = (i * 180) / n, e = ((i + 1) * 180) / n, hell = Math.max(0, Math.min(1, (a - 10) / 120)), f = i % 4 === 1 || i % 4 === 2 ? misch(misch(GRUND.blau, '#ffffff', 0.5), '#ffffff', hell * 0.45) : misch(dach[2], dach[0], hell);
    s.flaeche([punkt(a, y), punkt(e, y), punkt(e, y + d), punkt(a, y + d)], f, i % 4 === 1 || i % 4 === 2 ? { licht: '#FFD98A', s: f, sw: 0.6 } : { s: f, sw: 0.6 });
  }
  const bogen = (k: number, yy: number) => Array.from({ length: 19 }, (_, i) => punkt(i * 10, yy, k));
  s.flaeche(bogen(1, y + d), dach[1]); s.flaeche(bogen(0.84, y + d + 0.01), GLAS_HELL, { licht: '#FFE08A' });
  for (const g of [45, 90, 135]) { const [a, b] = [s.p(...punkt(g, y + d + 0.02, 0.84)), s.p(m, y + d + 0.02, z)]; s.aus.push({ d: `M${b}L${a}`, s: '#ffffff', sw: 1.3 }); }
  s.fenster('l', y + d, [m - 0.62, m - 0.17, m + 0.28], [0.03], 0.34, z * 0.72, misch(GRUND.blau, '#ffffff', 0.32), true);
}
/** Dach über dem Bahnsteig, auf Stützen. */
function bahnsteigdach(s: Stift, von: number, bis: number, dach: Material) {
  for (let y = von + 0.2; y <= bis - 0.1; y += 1.15) s.koerper(0.42, y, 0.12, 0.08, 0.08, 1, TON, 0.03);
  s.koerper(0.04, von, 1.12, 0.84, bis - von, 0.09, dach, 0.06);
}
const HAUS: ((s: Stift, dach: Material) => void)[] = [
  (s, dach) => { // Haltepunkt: Wartehäuschen und Uhr
    s.schatten(-1.3, -1.1, 1, 2, 0.8);
    s.koerper(-1.25, -1, 0, 0.1, 1.8, 1, [GLAS_HELL, GLAS_HELL, GLAS], 0.03);
    s.koerper(-1.1, -0.7, 0, 0.3, 1.2, 0.3, material('#a5835f'), 0.05);
    for (const y of [-1, 0.72]) s.koerper(-0.42, y, 0, 0.09, 0.09, 1, TON, 0.03);
    s.koerper(-1.4, -1.15, 1, 1.15, 2.1, 0.16, dach, 0.12);
    s.koerper(-0.62, 1.35, 0, 0.1, 0.1, 1.55, material('#3a424d'), 0.04); uhr(s, -0.57, 1.4, 1.78, 4.4);
  },
  (s, dach) => { // Dorfbahnhof: Haus mit Uhr an der Wand
    s.schatten(-1.75, -1.4, 1.5, 2.9, 1.2);
    s.koerper(-1.75, -1.4, 0, 1.5, 2.9, 1.2, TON, 0.1);
    s.fenster('r', -0.25, [-1.15, -0.6, 0.5, 1.05], [0.26], 0.3, 0.52, GLAS, true); s.fenster('r', -0.25, [-0.06], [0.02], 0.38, 0.78, misch(GRUND.blau, '#ffffff', 0.32), true);
    s.fenster('l', 1.5, [-1.5, -0.92], [0.26], 0.32, 0.52, GLAS_HELL, true);
    s.koerper(-1.87, -1.52, 1.2, 1.74, 3.14, 0.17, dach, 0.12); s.koerper(-1.62, -1.25, 1.37, 1.24, 2.6, 0.3, dach, 0.16);
    uhr(s, -0.12, 0.05, 1.62, 4);
  },
  (s, dach) => { // Stadtbahnhof: dazu der Uhrturm
    s.schatten(-1.85, -1.7, 1.6, 3.7, 1.4);
    fluegel(s, -1.85, -1.8, 1.6, 2.5, 1.35, dach, 1); turm(s, -1.65, 0.62, 1.12, 2.65, dach, 4.4); fluegel(s, -1.85, 1.68, 1.6, 0.72, 0.95, dach, 1);
  },
  (s, dach) => { // Großstadtbahnhof: zwei Türme, Dach über dem Bahnsteig
    s.schatten(-2.3, -2.2, 2, 4.6, 1.8);
    turm(s, -2.1, -2.25, 1.05, 3.05, dach, 3.8); fluegel(s, -2.3, -1.2, 2.05, 2.5, 1.62, dach, 2); turm(s, -1.75, 1.25, 1.12, 2.5, dach, 4.2);
    bahnsteigdach(s, -2, 3.2, dach);
  },
  (s, dach) => { // Hauptbahnhof: Glashalle mit Turm
    s.schatten(-2.7, -2.3, 2.5, 4.6, 2);
    turm(s, -2.5, -2.45, 1.05, 3.6, dach, 4); halle(s, -2.55, -1.3, 2.35, 3.65, 0.9, dach);
    bahnsteigdach(s, -2, 3.9, dach);
  },
  (s, dach) => { // Weltbahnhof: zwei Hallen, hoher Turm mit Münze
    s.schatten(-3.4, -2.3, 3.2, 4.6, 2.2);
    turm(s, -2.3, -2.75, 1.25, 4.6, dach, 4.8);
    const [u, v] = welt(s.mitte, -1.68, -2.13, 5.42); s.schein(u, v, 18); s.kreis(u + 1.2, v, 6.2, '#e88700', { licht: '#E88700' }); s.kreis(u, v, 6.2, '#ffc800', { licht: '#FFE27A' });
    halle(s, -3.45, -1.3, 1.6, 3.35, 0.85, dach); halle(s, -1.95, -1.3, 1.8, 3.65, 1.25, dach);
    bahnsteigdach(s, -2.1, 4.1, dach);
  },
];
/** Was auf dem Vorplatz steht, von hinten nach vorn. */
function schmuck(m: Punkt, b: BahnhofBau): Flaeche[] {
  const da: [number, () => Flaeche[]][] = [], hat = (x: string) => b.schmuck.includes(x);
  const ding = (art: Parameters<typeof zeichneDing>[1]['art'], x: number, y: number, farbe: keyof typeof GRUND) => da.push([x + y, () => zeichneDing(m, { art, farbe, ort: [x, y] })]);
  const eigen = (x: number, y: number, f: (s: Stift, a: number, b: number) => void) => da.push([x + y, () => { const s = new Stift(m); f(s, ...welt(m, x, y)); return s.aus; }]);
  if (hat('bf-bank')) { ding('bank', 0.05, 3.2, 'blau'); ding('bank', 0.05, 4.3, 'blau'); }
  if (hat('bf-blumen')) { ding('beet', -2.15, 5.15, 'koralle'); ding('beet', -0.45, 5.15, 'rosa'); }
  if (hat('bf-kirsche')) for (const [x, y] of [[-4.15, 2.5], [-4.2, 4.1], [-4, 5.6]]) eigen(x, y, (s) => s.baum(x, y, 1.05, '#ff9ec4'));
  if (hat('bf-kiosk')) ding('markt', -3.05, 4.35, 'gelb');
  if (hat('bf-brunnen')) ding('brunnen', -1.35, 4.2, 'blau');
  if (hat('bf-statue')) ding('denkmal', -3.05, 2.9, 'gelb');
  if (hat('bf-koffer')) eigen(-2.2, 2.8, (s) => { s.koerper(-2.4, 2.65, 0, 0.4, 0.55, 0.26, material(GRUND.koralle), 0.06); s.koerper(-2.36, 2.71, 0.26, 0.32, 0.42, 0.22, material(GRUND.blau), 0.06); s.koerper(-2.32, 2.77, 0.48, 0.24, 0.3, 0.18, material(GRUND.gelb), 0.05); });
  if (hat('bf-uhr')) eigen(0.4, 5.3, (s) => { s.koerper(0.33, 5.23, 0, 0.14, 0.14, 1.45, material('#3a424d'), 0.05); uhr(s, 0.4, 5.3, 1.72, 5.2); });
  if (hat('bf-fahnen')) for (const [i, y] of [-0.9, 0, 0.9].entries()) eigen(-4, y, (s, u, v) => { s.aus.push({ d: `M${u} ${v}V${v - 34}`, s: '#3a424d', sw: 1.6 }, { d: `M${u} ${v - 34}Q${u + 6} ${v - 37} ${u + 9} ${v - 33}T${u + 18} ${v - 33}V${v - 23}Q${u + 12} ${v - 21} ${u + 9} ${v - 23}T${u} ${v - 24}Z`, f: [GRUND.gelb, GRUND.koralle, GRUND.gruen][i] }); });
  if (hat('bf-ballons')) eigen(-1.35, 2.5, (s) => { // Bogen vor dem Eingang
    for (let i = 0; i <= 12; i++) { const w = (i / 12) * Math.PI, [u, v] = welt(m, -1.35 - Math.cos(w) * 0.95, 2.6, Math.sin(w) * 1.75); s.kreis(u, v, i % 2 ? 3.7 : 4.5, [GRUND.koralle, '#ffffff', GRUND.gelb, GRUND.blau][i % 4]); }
  });
  if (hat('bf-lichter')) eigen(-3.8, 2.4, (s) => { // Lichterkette am linken Rand
    const p = [1.6, 2.85, 4.1, 5.35].map((y) => welt(m, -3.75, y)), h = 24;
    for (const [u, v] of p) s.aus.push({ d: `M${u} ${v}V${v - h}`, s: '#3a424d', sw: 1.5 });
    for (let i = 0; i < 3; i++) { const [a, c] = p[i], [d, e] = p[i + 1]; s.aus.push({ d: `M${a} ${c - h}Q${(a + d) / 2} ${(c + e) / 2 - h + 13} ${d} ${e - h}`, s: '#3a424d', sw: 0.9 });
      for (const q of [0.2, 0.4, 0.6, 0.8]) { const u = a + (d - a) * q, v = c + (e - c) * q - h + 26 * q * (1 - q) + 1; s.schein(u, v, 7, 7, 0.8); s.kreis(u, v, 1.9, [GRUND.gelb, GRUND.koralle, GRUND.blau, GRUND.gruen][Math.round(q * 5) % 4], { licht: ['#FFE27A', '#FF9A8C', '#9DB9FF', '#8FE3B5'][Math.round(q * 5) % 4] }); } }
  });
  return da.sort((x, y) => x[0] - y[0]).flatMap(([, f]) => f());
}
/** Ausschnitt um einen Bahnhof bei [0, 0]: links, oben, Breite, Höhe. */
export const bahnhofBox = (stufe: number, platz: boolean): readonly [number, number, number, number] => (platz ? [-184, -Math.max(80, BAHNHOF_HOCH[stufe - 1] + 12), 272, Math.max(80, BAHNHOF_HOCH[stufe - 1] + 12) + 58] : [-92, -BAHNHOF_HOCH[stufe - 1] - 12, 160, BAHNHOF_HOCH[stufe - 1] + 62]);
/** Ein Stück Schmuck für sich, mit passendem Ausschnitt. mitte: x, y, Höhe über dem Boden in Punkten, halbe Breite. */
const AUSSCHNITT: Record<string, [number, number, number, number]> = {
  'bf-bank': [0.05, 3.75, 4, 28], 'bf-blumen': [-1.3, 5.15, 4, 38], 'bf-koffer': [-2.2, 2.9, 6, 17], 'bf-kirsche': [-4.1, 4.05, 12, 40], 'bf-fahnen': [-4, 0, 22, 36], 'bf-kiosk': [-3.05, 4.35, 12, 28],
  'bf-lichter': [-3.75, 3.5, 13, 46], 'bf-uhr': [0.4, 5.3, 19, 25], 'bf-teppich': [-1.35, 3.1, 0, 26], 'bf-ballons': [-1.35, 2.6, 16, 28], 'bf-brunnen': [-1.35, 4.2, 9, 26], 'bf-statue': [-3.05, 2.9, 14, 24], 'bf-neon': [-1.35, 2.2, 42, 24], 'bf-strahler': [-1.3, 0, 30, 70],
};
export function zeichneSchmuck(id: string): [Flaeche[], [number, number, number, number]] {
  const [x, y, hoch, r] = AUSSCHNITT[id] ?? [0, 0, 0, 60], [u, v] = welt([0, 0], x, y), b = { ...ANFANG_BAU, stufe: 6, schmuck: [id] };
  const nah = id === 'bf-teppich' || id === 'bf-neon' || id === 'bf-strahler';
  return [nah ? zeichneBahnhof(b, [0, 0]).map((f) => ({ ...f, nurNachts: undefined })) : schmuck([0, 0], b), [u - r, v - hoch - r, 2 * r, 2 * r]];
}
