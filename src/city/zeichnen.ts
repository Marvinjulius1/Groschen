/**
 * Zeichnet die Stadt als Vektorflächen. Reine Funktionen ohne React.
 * Koordinaten: x läuft nach rechts unten, y nach links unten, z nach oben. Eine Einheit = E Punkte.
 */
import type { Deko, Farbname, Gebaeude } from '@/content/typen';
import { VIERTEL } from '@/content';

export const WELT = { b: 390, h: 700 };
export const E = 18;
const FELD = 6.8, ABSTAND = 8, RASTER = 2.25;

export interface Flaeche { d: string; f?: string; s?: string; sw?: number; o?: number }
type Punkt = [number, number];
type Material = [string, string, string];

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const misch = (a: string, b: string, t: number) => { const q = hex(b); return '#' + hex(a).map((p, i) => Math.round(p + (q[i] - p) * t).toString(16).padStart(2, '0')).join(''); };
const material = (c: string): Material => [misch(c, '#ffffff', 0.34), c, misch(c, '#0b1a4a', 0.24)];
const TON: Material = ['#ffffff', '#e9eff2', '#c6d2da'];
const GRUND: Record<Farbname, string> = { blau: '#0a55f5', gruen: '#00b25b', gelb: '#ffc800', koralle: '#ff5c49', rosa: '#ff9ec4' };

/** Mitte eines Stadtviertels. 0 liegt vorne, die nächsten wechseln rechts und links nach hinten. */
export const mitte = (k: number): Punkt => [195 + (k % 2 ? 1 : -1) * (ABSTAND * E) / 2, 566 - k * (ABSTAND * E) / 2];
export const welt = (m: Punkt, x: number, y: number, z = 0): Punkt => [m[0] + (x - y) * E, m[1] + ((x + y) * E) / 2 - z * E];

class Stift {
  aus: Flaeche[] = [];
  constructor(private m: Punkt) {}
  p(x: number, y: number, z = 0) { const [a, b] = welt(this.m, x, y, z); return `${a.toFixed(1)} ${b.toFixed(1)}`; }
  flaeche(pts: [number, number, number][], f: string, extra: Partial<Flaeche> = {}) { this.aus.push({ d: 'M' + pts.map((q) => this.p(...q)).join('L') + 'Z', f, ...extra }); }
  umriss(x: number, y: number, w: number, d: number, r: number, n = 5): Punkt[] {
    const o: Punkt[] = [];
    for (const [cx, cy, a0] of [[x + w - r, y + d - r, 0], [x + r, y + d - r, 90], [x + r, y + r, 180], [x + w - r, y + r, 270]])
      for (let k = 0; k <= n; k++) { const a = ((a0 + (k * 90) / n) * Math.PI) / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
    return o;
  }
  /** Körper mit runden Ecken. Die Seiten werden je nach Richtung zum Licht heller oder dunkler. */
  koerper(x: number, y: number, z: number, w: number, d: number, h: number, [oben, links, rechts]: Material, r = 0.35) {
    const u = this.umriss(x, y, w, d, r, r > 0.6 ? 7 : 4);
    const seiten: [number, () => void][] = [];
    u.forEach((a, k) => {
      const b = u[(k + 1) % u.length];
      const nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny);
      if (l < 1e-6 || (nx + ny) / l < 0.02) return;
      const c = misch(links, rechts, Math.max(0, Math.min(1, ((nx - ny) / l + 1) / 2)));
      seiten.push([a[0] + a[1] + b[0] + b[1], () => this.flaeche([[...a, z], [...b, z], [...b, z + h], [...a, z + h]], c, { s: c, sw: 0.7 })]);
    });
    seiten.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
    this.flaeche(u.map((q) => [...q, z + h] as [number, number, number]), oben);
  }
  schatten(x: number, y: number, w: number, d: number, h: number, r = 0.35) {
    const k = Math.min(h * 0.4, 1.1);
    this.flaeche(this.umriss(x + 0.1, y + 0.1, w + k, d + 0.12, r, 3).map((q) => [...q, 0] as [number, number, number]), '#0b5a33', { o: 0.13 });
  }
  fenster(seite: 'l' | 'r', fest: number, von: number[], z: number[], w: number, h: number, f: string) {
    const d = von.flatMap((a) => z.map((zz) => {
      const q = seite === 'l' ? [[a, fest], [a + w, fest]] : [[fest, a], [fest, a + w]];
      return `M${this.p(q[0][0], q[0][1], zz)}L${this.p(q[1][0], q[1][1], zz)}L${this.p(q[1][0], q[1][1], zz + h)}L${this.p(q[0][0], q[0][1], zz + h)}Z`;
    })).join('');
    if (d) this.aus.push({ d, f, s: f, sw: 1.3 });
  }
  kreis(x: number, y: number, r: number, f: string, extra: Partial<Flaeche> = {}, ry = r) { this.aus.push({ d: `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`, f, ...extra }); }
  baum(x: number, y: number, k = 1, farbe = '#1fb267') {
    const [a, b] = welt(this.m, x, y), r = E * 0.42 * k;
    this.kreis(a + 3, b + 1, r, '#0b5a33', { o: 0.14 }, r * 0.45);
    this.aus.push({ d: `M${a} ${b}V${b - r * 1.3}`, s: '#8a6a4f', sw: 2.4 });
    this.kreis(a, b - r * 1.8, r, farbe);
    this.kreis(a - r * 0.22, b - r * 2.05, r * 0.62, misch(farbe, '#ffffff', 0.28));
  }
}

const reihe = (von: number, bis: number, schritt: number) => { const o: number[] = []; for (let v = von; v <= bis + 1e-6; v += schritt) o.push(v); return o; };

function haus(s: Stift, x: number, y: number, w: number, h: number, form: Gebaeude['form'], mat: Material, licht: string, schattenlicht: string) {
  if (form === 'rund') { s.koerper(x, y, 0, w, w, h, mat, w / 2 - 0.001); return; }
  s.koerper(x, y, 0, w, w, h, mat);
  if (form === 'laden') {
    s.fenster('l', y + w, [x + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), licht);
    s.fenster('r', x + w, [y + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), schattenlicht);
  } else {
    const z = reihe(0.38, h - 0.45, 0.62);
    s.fenster('l', y + w, reihe(x + 0.34, x + w - 0.5, 0.52), z, 0.24, 0.28, licht);
    s.fenster('r', x + w, reihe(y + 0.34, y + w - 0.5, 0.52), z, 0.24, 0.28, schattenlicht);
  }
}

const eckeVon = (g: Gebaeude): Punkt => [-3.05 + g.platz[0] * RASTER, -3.05 + g.platz[1] * RASTER];
const breiteVon = (g: Gebaeude) => (g.form === 'rund' ? 1.5 : 1.75);

export function zeichneGebaeude(viertel: number, g: Gebaeude, stufe: number): Flaeche[] {
  const s = new Stift(mitte(viertel));
  const [x, y] = eckeVon(g), w = breiteVon(g), c = GRUND[g.farbe];
  const mat = stufe > 0 ? material(c) : (TON.map((t) => misch(t, c, 0.13)) as Material);
  const hell = stufe > 0 ? misch(c, '#ffffff', 0.78) : misch('#d5dfe6', c, 0.12);
  const dunkel = stufe > 0 ? misch(c, '#ffffff', 0.55) : misch('#b7c5cf', c, 0.12);
  const h = g.hoehe;
  s.schatten(x, y, w, w, h, g.form === 'rund' ? w / 2 - 0.001 : 0.35);
  haus(s, x, y, w, h, g.form, mat, hell, dunkel);
  let z = h;
  if (stufe > 0 && g.form === 'laden') { s.koerper(x - 0.08, y - 0.08, z, w + 0.16, w + 0.3, 0.18, TON); z += 0.18; }
  if (stufe >= 2) { // Wiederholung geschafft: ein Stockwerk mehr
    const i = 0.2, r = g.form === 'rund' ? (w - 2 * i) / 2 - 0.001 : 0.3;
    s.koerper(x + i, y + i, z, w - 2 * i, w - 2 * i, 0.85, TON, r);
    if (g.form !== 'rund') { s.fenster('l', y + w - i, reihe(x + 0.5, x + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, c); s.fenster('r', x + w - i, reihe(y + 0.5, y + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, misch(c, '#0b1a4a', 0.15)); }
    z += 0.85;
  }
  if (stufe >= 3) { // Profi-Aufgabe geschafft: der Groschen auf dem Dach
    const r = 0.42; s.koerper(x + w / 2 - r, y + w / 2 - r, z, 2 * r, 2 * r, 0.3, material('#ffc800'), r - 0.001);
  }
  return s.aus;
}
/** Bodenpunkt und Dachhöhe eines Gebäudes in Weltpunkten, für Tippflächen und Animation. */
export function ortVon(viertel: number, g: Gebaeude, stufe = 0) {
  const [x, y] = eckeVon(g), w = breiteVon(g);
  const [cx, cy] = welt(mitte(viertel), x + w / 2, y + w / 2);
  return { x: cx, y: cy, fuss: cy + (w * E) / 2, hoehe: (g.hoehe + (stufe >= 2 ? 0.85 : 0) + (stufe >= 3 ? 0.3 : 0)) * E };
}
const tiefeVon = (g: Gebaeude) => g.platz[0] + g.platz[1];
export const vonHintenNachVorn = (gs: Gebaeude[]) => [...gs].sort((a, b) => tiefeVon(a) - tiefeVon(b));

/** Silhouetten der Viertel, die noch kommen: [Platz x, Platz y, Höhe, Form] */
const AUSBLICK: Record<string, [number, number, number, Gebaeude['form']][]> = {
  wohnung: [[0, 0, 1.9, 'haus'], [1, 0, 2.3, 'haus'], [2, 0, 1.4, 'haus'], [0, 1, 1.6, 'haus'], [1, 1, 1.2, 'haus']],
  bank: [[0, 0, 2.4, 'haus'], [1, 0, 1.9, 'haus'], [0, 1, 1.9, 'haus'], [1, 1, 1.2, 'rund'], [2, 0, 1.2, 'laden']],
  boerse: [[0, 0, 3.3, 'haus'], [1, 0, 2.5, 'haus'], [0, 1, 2.8, 'haus'], [2, 0, 1.7, 'rund'], [1, 1, 0.9, 'laden']],
  wirtschaft: [[0, 0, 3.7, 'haus'], [1, 0, 2.6, 'haus'], [0, 1, 2.2, 'haus'], [1, 1, 1.4, 'rund'], [2, 0, 1.6, 'haus']],
};
export function zeichneAusblick(k: number, id: string): Flaeche[] {
  const s = new Stift(mitte(k));
  for (const [i, j, h, form] of [...(AUSBLICK[id] ?? [])].sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const x = -3.05 + i * RASTER, y = -3.05 + j * RASTER;
    s.schatten(x, y, 1.75, 1.75, h); haus(s, x, y, 1.75, h, form, TON, '#d5dfe6', '#b7c5cf');
  }
  s.baum(1.6, 1.9, 0.95); s.baum(2.7, 1.3, 0.85); s.baum(1, 2.8, 0.9);
  return s.aus;
}
/** Wiese, Straßen, Felder und Parks. Ändert sich nur mit dem Stadtplatz-Belag. */
export function zeichneBoden(platz: Record<string, string>): Flaeche[] {
  const aus: Flaeche[] = [];
  const zellen: { m: Punkt; k: number | null }[] = [];
  const weg = ABSTAND * E;
  for (let k = -3; k < 9; k++) for (const off of [-2 * weg, 0, 2 * weg]) {
    const m = mitte(((k % 2) + 2) % 2 ? 1 : 0);
    zellen.push({ m: [m[0] + off, 566 - (k * weg) / 2], k: off === 0 && k >= 0 && k < VIERTEL.length ? k : null });
  }
  for (const { m, k } of zellen.sort((a, b) => a.m[1] - b.m[1])) {
    const s = new Stift(m), h = FELD / 2;
    s.flaeche(s.umriss(-4, -4, 8, 8, 0.01, 1).map((q) => [...q, 0] as [number, number, number]), '#f4fbf6', { s: '#f4fbf6', sw: 1 });
    s.flaeche(s.umriss(-h, -h, FELD, FELD, 0.8).map((q) => [...q, 0] as [number, number, number]), k === null ? '#bfeccb' : '#d9f4df');
    if (k === null) for (const [x, y, g] of [[-2, -1.6, 1.15], [0.3, -2.2, 1], [2.1, -0.9, 1.05], [-0.8, 0.5, 1.15], [1.2, 1.7, 1], [-2.2, 1.9, 0.95]]) s.baum(x, y, g);
    else {
      const farbe = platz[VIERTEL[k].id];
      if (VIERTEL[k].status === 'gestaltet') s.flaeche(s.umriss(1.35, 1.35, 1.85, 1.85, 0.5).map((q) => [...q, 0] as [number, number, number]), farbe ? misch(farbe, '#ffffff', 0.35) : '#f4fbf6');
    }
    aus.push(...s.aus);
  }
  return aus;
}
export function zeichneDeko(k: number, d: Deko): Flaeche[] {
  const s = new Stift(mitte(k)), [x, y] = d.ort, c = GRUND[d.farbe], [a, b] = welt(mitte(k), x, y);
  if (d.art === 'baum') s.baum(x, y, 1.2, c);
  if (d.art === 'laterne') {
    s.kreis(a, b, 4, '#0b5a33', { o: 0.18 }, 2);
    s.aus.push({ d: `M${a} ${b}V${b - 26}`, s: '#111318', sw: 2.4 });
    s.kreis(a, b - 30, 9, c, { o: 0.3 }); s.kreis(a, b - 30, 5, c);
  }
  if (d.art === 'hund') {
    s.kreis(a, b, 9, '#0b5a33', { o: 0.14 }, 3);
    s.aus.push({ d: `M${a - 5} ${b - 1}V${b - 6}M${a + 4} ${b - 1}V${b - 6}`, s: misch(c, '#0b1a4a', 0.25), sw: 3 });
    s.aus.push({ d: `M${a - 5} ${b - 8}H${a + 4}`, s: c, sw: 8 });
    s.aus.push({ d: `M${a - 9} ${b - 10}L${a - 12} ${b - 15}`, s: c, sw: 3 });
    s.kreis(a + 7, b - 14, 5.5, c);
    s.aus.push({ d: `M${a + 4} ${b - 17}L${a + 3} ${b - 12}`, s: misch(c, '#0b1a4a', 0.3), sw: 3.4 });
    s.kreis(a + 9, b - 15, 1.1, '#111318');
  }
  return s.aus;
}
