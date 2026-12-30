/**
 * Der Zeichenstift der Stadt: Farben, Licht und Grundkörper. Reine Funktionen ohne React.
 * Koordinaten: x läuft nach rechts unten, y nach links unten, z nach oben. Eine Einheit = E Punkte.
 */
import { VIERTEL } from '@/content';
import type { Farbname } from '@/content/typen';

export const E = 18;
/** ABSTAND: von Straße zu Straße. RASTER: von Haus zu Haus. Mehr heißt mehr Luft, dann muss auch WELT.b mitwachsen, damit am Rand nichts abgeschnitten wird. */
export const ABSTAND = 9.6, RASTER = 2.55, FELD = ABSTAND - 1.2;
/** Alles im Viertel ist für ein Raster von 2.25 eingerichtet: Wege, Deko, Laternen. WEIT zieht es mit auseinander. */
export const WEIT = RASTER / 2.25;
export const weit = ([x, y]: readonly [number, number]): Punkt => [x * WEIT, y * WEIT];
/** Wo das erste Haus eines Viertels beginnt. */
export const ECKE = -2.175 * WEIT - 0.875;
/** Hier liegt das erste Viertel. Kommt eins dazu, wächst die Stadt nach oben, vorn bleibt alles gleich. */
export const VORN = 226 + (VIERTEL.length * ABSTAND * E) / 2;
export const WELT = { b: 428, h: VORN + 148 };
/** So weit laufen Wiese und Straßen oben und unten über die Stadt hinaus, damit man nie eine Kante sieht. */
export const RAND = 180;

/** licht: Farbe bei Nacht, wenn etwas leuchtet. nurNachts: gibt es am Tag nicht. f 'schein' ist ein weicher Lichtfleck. */
export interface Flaeche { d: string; f?: string; s?: string; sw?: number; o?: number; licht?: string; nurNachts?: boolean }
export type Punkt = [number, number];
export type Material = [string, string, string];

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export const misch = (a: string, b: string, t: number) => { const q = hex(b); return '#' + hex(a).map((p, i) => Math.round(p + (q[i] - p) * t).toString(16).padStart(2, '0')).join(''); };
/** Eine Farbe im Mondlicht: abgedunkelt und ins Blaue gezogen, aber noch zu erkennen. */
export function imMondlicht(c: string) {
  if (!c.startsWith('#')) return c;
  const [r, g, b] = hex(c), warm = Math.max(0, Math.min(r, g) - b) / 255; // Gelb soll nachts Bernstein werden, nicht Oliv.
  const kuehl = Math.max(0, b - Math.max(r, g)) / 255; // Blaue Häuser sollen sich vom Dunkel abheben.
  return misch('#' + [r * (0.34 + 0.32 * (r > g ? warm : 0)) + kuehl * 26, g * 0.42 + kuehl * 62, b * 0.64 + kuehl * 34].map((p) => Math.round(p).toString(16).padStart(2, '0')).join(''), '#101f4a', 0.2);
}
/** boden: Wiese und Straßen liegen nachts tiefer im Dunkeln, damit sich die Häuser abheben. */
const tief = (c: string) => (c.startsWith('#') ? misch(imMondlicht(c), '#0C1636', 0.42) : c);
/** Dieselben Flächen bei Tag oder bei Nacht. */
export const beleuchtet = (fl: Flaeche[], nacht: boolean, boden = false): Flaeche[] => nacht
  ? fl.map((x) => x.nurNachts ? x : x.licht ? { ...x, f: x.f && x.f !== 'none' ? x.licht : x.f, s: x.s && x.licht, o: 1 } : { ...x, f: x.f && (boden ? tief : imMondlicht)(x.f), s: x.s && (boden ? tief : imMondlicht)(x.s) })
  : fl.filter((x) => !x.nurNachts);
/** Wiese und Himmel der Stadt. */
export const HIMMEL = { tag: { oben: '#BFE4FF', wiese: '#bfeccb', schrift: '#111318', neben: '#3E4853' }, nacht: { oben: '#0C1636', wiese: tief('#bfeccb'), schrift: '#FFFFFF', neben: '#C3CEEA' } };
export const material = (c: string): Material => [misch(c, '#ffffff', 0.34), c, misch(c, '#0b1a4a', 0.24)];
export const TON: Material = ['#ffffff', '#e9eff2', '#c6d2da'];
export const GRUND: Record<Farbname, string> = { blau: '#0a55f5', gruen: '#00b25b', gelb: '#ffc800', koralle: '#ff5c49', rosa: '#ff9ec4' };

/** Mitte einer Reihe der Stadt. 0 liegt vorne, die nächsten wechseln rechts und links nach hinten. */
export const reihenmitte = (r: number): Punkt => [WELT.b / 2 + (r % 2 ? 1 : -1) * (ABSTAND * E) / 2, VORN - r * (ABSTAND * E) / 2];
/** In der Mitte der Stadt, zwischen dem 3. und dem 4. Viertel, liegt der Marktplatz. */
export const MARKT = 3;
/** Die Reihe, in der Viertel k steht. */
export const reiheVon = (k: number) => (k < MARKT ? k : k + 1);
export const mitte = (k: number): Punkt => reihenmitte(reiheVon(k));
/** Liegt Viertel k rechts in der Stadt? */
export const istRechts = (k: number) => reiheVon(k) % 2 === 1;
export const welt = (m: Punkt, x: number, y: number, z = 0): Punkt => [m[0] + (x - y) * E, m[1] + ((x + y) * E) / 2 - z * E];

export class Stift {
  aus: Flaeche[] = [];
  constructor(private m: Punkt) {}
  get mitte() { return this.m; }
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
  /** an: Nachts brennt hier Licht. In einigen Fenstern schläft schon jemand. */
  fenster(seite: 'l' | 'r', fest: number, von: number[], z: number[], w: number, h: number, f: string, an = false) {
    const alle = von.flatMap((a) => z.map((zz) => {
      const q = seite === 'l' ? [[a, fest], [a + w, fest]] : [[fest, a], [fest, a + w]];
      return `M${this.p(q[0][0], q[0][1], zz)}L${this.p(q[1][0], q[1][1], zz)}L${this.p(q[1][0], q[1][1], zz + h)}L${this.p(q[0][0], q[0][1], zz + h)}Z`;
    }));
    const wach = (i: number) => alle.length < 3 || (i * 7 + alle.length * 3 + (seite === 'l' ? 0 : 2)) % 10 < 7;
    const hell = alle.filter((_, i) => an && wach(i)).join(''), aus = alle.filter((_, i) => !(an && wach(i))).join('');
    if (aus) this.aus.push({ d: aus, f, s: f, sw: 1.3 });
    if (hell) this.aus.push({ d: hell, f, s: f, sw: 1.3, licht: seite === 'l' ? '#FFE08A' : '#FFC95C' });
  }
  kreis(x: number, y: number, r: number, f: string, extra: Partial<Flaeche> = {}, ry = r) { this.aus.push({ d: `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r} ${ry} 0 1 0 ${2 * r} 0a${r} ${ry} 0 1 0 ${-2 * r} 0Z`, f, ...extra }); }
  schein(a: number, b: number, r: number, ry = r, o = 1) { this.kreis(a, b, r, 'schein', { nurNachts: true, o }, ry); }
  /** Straßenlaterne: am Tag aus, nachts mit Lichtkegel auf dem Boden. */
  lampe(x: number, y: number, farbe = '#FFD45E', gross = false) {
    const [a, b] = welt(this.m, x, y), h = gross ? 30 : 23, r = gross ? 5 : 3.4;
    this.schein(a, b, gross ? 32 : 26, gross ? 16 : 13, 0.8);
    this.kreis(a, b, 3.4, '#0b5a33', { o: 0.18 }, 1.7);
    this.aus.push({ d: `M${a} ${b}V${b - h + r}`, s: '#3a424d', sw: gross ? 2.4 : 1.8 });
    this.kreis(a, b - h, r, gross ? misch(farbe, '#ffffff', 0.4) : '#ffffff', { s: '#3a424d', sw: 1 });
    this.kreis(a, b - h, r, farbe, { nurNachts: true, licht: misch(farbe, '#ffffff', 0.45) });
    this.schein(a, b - h, gross ? 17 : 12);
  }
  baum(x: number, y: number, k = 1, farbe = '#1fb267') {
    const [a, b] = welt(this.m, x, y), r = E * 0.42 * k;
    this.kreis(a + 3, b + 1, r, '#0b5a33', { o: 0.14 }, r * 0.45);
    this.aus.push({ d: `M${a} ${b}V${b - r * 1.3}`, s: '#8a6a4f', sw: 2.4 });
    this.kreis(a, b - r * 1.8, r, farbe);
    this.kreis(a - r * 0.22, b - r * 2.05, r * 0.62, misch(farbe, '#ffffff', 0.28));
  }
}
