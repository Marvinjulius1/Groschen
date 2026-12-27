/**
 * Zeichnet die Stadt als Vektorflächen. Reine Funktionen ohne React.
 * Koordinaten: x läuft nach rechts unten, y nach links unten, z nach oben. Eine Einheit = E Punkte.
 */
import type { Deko, Farbname, Gebaeude } from '@/content/typen';
import { VIERTEL } from '@/content';

export const WELT = { b: 390, h: 700 };
export const E = 18;
const FELD = 6.8, ABSTAND = 8, RASTER = 2.25;

/** licht: Farbe bei Nacht, wenn etwas leuchtet. nurNachts: gibt es am Tag nicht. f 'schein' ist ein weicher Lichtfleck. */
export interface Flaeche { d: string; f?: string; s?: string; sw?: number; o?: number; licht?: string; nurNachts?: boolean }
type Punkt = [number, number];
type Material = [string, string, string];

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
const material = (c: string): Material => [misch(c, '#ffffff', 0.34), c, misch(c, '#0b1a4a', 0.24)];
const TON: Material = ['#ffffff', '#e9eff2', '#c6d2da'];
const GRUND: Record<Farbname, string> = { blau: '#0a55f5', gruen: '#00b25b', gelb: '#ffc800', koralle: '#ff5c49', rosa: '#ff9ec4' };

/** Mitte eines Stadtviertels. 0 liegt vorne, die nächsten wechseln rechts und links nach hinten. */
export const mitte = (k: number): Punkt => [195 + (k % 2 ? 1 : -1) * (ABSTAND * E) / 2, 566 - k * (ABSTAND * E) / 2];
export const welt = (m: Punkt, x: number, y: number, z = 0): Punkt => [m[0] + (x - y) * E, m[1] + ((x + y) * E) / 2 - z * E];

class Stift {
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

const reihe = (von: number, bis: number, schritt: number) => { const o: number[] = []; for (let v = von; v <= bis + 1e-6; v += schritt) o.push(v); return o; };

function fensterreihen(s: Stift, x: number, y: number, w: number, von: number, bis: number, licht: string, schattenlicht: string, an: boolean) {
  const z = reihe(von + 0.38, bis - 0.45, 0.62);
  s.fenster('l', y + w, reihe(x + 0.34, x + w - 0.5, 0.52), z, 0.24, 0.28, licht, an);
  s.fenster('r', x + w, reihe(y + 0.34, y + w - 0.5, 0.52), z, 0.24, 0.28, schattenlicht, an);
}
/** Zeichnet den Grundbau und gibt die Höhe zurück, auf der das nächste Stockwerk aufsetzt. */
function haus(s: Stift, x: number, y: number, w: number, h: number, form: Gebaeude['form'], mat: Material, licht: string, schattenlicht: string, an: boolean): number {
  if (form === 'rund') {
    s.koerper(x, y, 0, w, w, h, mat, w / 2 - 0.001);
    if (an) for (const z of reihe(0.45, h - 0.35, 0.62)) for (const [i, q] of [0.12, 0.36, 0.62, 0.86].entries()) if ((i + Math.round(z * 3)) % 4) { // Fenster folgen der Rundung
      const wo = (q * 90 * Math.PI) / 180, [a, b] = welt(s.mitte, x + w / 2 + (w / 2) * Math.cos(wo), y + w / 2 + (w / 2) * Math.sin(wo), z);
      s.aus.push({ d: `M${a.toFixed(1)} ${b.toFixed(1)}V${(b - 4.6).toFixed(1)}`, s: licht, sw: 3, licht: '#FFE08A' });
    }
    return h;
  }
  if (form === 'saeulen') { // Sockel, Säulen vor dunkler Wand, Dachplatte
    s.koerper(x - 0.1, y - 0.1, 0, w + 0.2, w + 0.2, 0.2, TON, 0.2);
    s.koerper(x + 0.22, y + 0.22, 0.2, w - 0.44, w - 0.44, h - 0.5, [mat[0], mat[2], mat[2]], 0.2);
    if (an) { s.fenster('l', y + w - 0.21, [x + 0.42], [0.26], w - 0.84, h - 0.72, mat[2], true); s.fenster('r', x + w - 0.21, [y + 0.42], [0.26], w - 0.84, h - 0.72, mat[2], true); }
    for (const q of [0.04, 0.5, 0.96, 1.42]) if (q < 1.4) s.koerper(x + w - 0.29, y + q, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
    for (const q of [0.04, 0.5, 0.96, 1.42]) s.koerper(x + q, y + w - 0.29, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
    s.koerper(x - 0.08, y - 0.08, h - 0.3, w + 0.16, w + 0.16, 0.3, mat, 0.25);
    return h;
  }
  if (form === 'stufen') { // Turm, der sich nach oben verjüngt
    const unten = h * 0.58, i = 0.24;
    s.koerper(x, y, 0, w, w, unten, mat); fensterreihen(s, x, y, w, 0, unten, licht, schattenlicht, an);
    s.koerper(x + i, y + i, unten, w - 2 * i, w - 2 * i, h - unten, mat, 0.3); fensterreihen(s, x + i - 0.05, y + i - 0.05, w - 2 * i + 0.05, unten - 0.1, h, licht, schattenlicht, an);
    return h;
  }
  s.koerper(x, y, 0, w, w, h, mat, form === 'giebel' ? 0.06 : 0.35);
  if (form === 'laden') {
    s.fenster('l', y + w, [x + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), licht, an);
    s.fenster('r', x + w, [y + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), schattenlicht, an);
  } else fensterreihen(s, x, y, w, 0, h, licht, schattenlicht, an);
  return h;
}
const GIEBEL = 0.85;
/** Satteldach: Giebel nach vorn links, große Dachfläche nach rechts. */
function giebeldach(s: Stift, x: number, y: number, w: number, z: number, wand: string, [hell, , dunkel]: Material) {
  const u = 0.12, m = x + w / 2;
  s.flaeche([[x - u, y - u, z - 0.05], [m, y - u, z + GIEBEL], [m, y + w + u, z + GIEBEL], [x - u, y + w + u, z - 0.05]], hell, { s: hell, sw: 1 });
  s.flaeche([[x, y + w, z], [x + w, y + w, z], [m, y + w, z + GIEBEL - 0.08]], wand);
  s.flaeche([[x + w + u, y - u, z - 0.05], [m, y - u, z + GIEBEL], [m, y + w + u, z + GIEBEL], [x + w + u, y + w + u, z - 0.05]], dunkel, { s: dunkel, sw: 1.5 });
}

const eckeVon = (g: Gebaeude): Punkt => [-3.05 + g.platz[0] * RASTER, -3.05 + g.platz[1] * RASTER];
const breiteVon = (g: Gebaeude) => (g.form === 'rund' ? 1.5 : 1.75);

/** Profi-Aufgabe geschafft: der Groschen auf dem Dach. Nachts leuchtet er sanft. */
const muenze = (s: Stift, x: number, y: number, z: number, r = 0.42) => {
  s.koerper(x - r, y - r, z, 2 * r, 2 * r, 0.3, material('#ffc800'), r - 0.001);
  const [a, b] = welt(s.mitte, x, y, z + 0.3);
  s.kreis(a, b, r * E * 1.36, '#ffd640', { nurNachts: true }, r * E * 0.68); s.schein(a, b - 2, 24, 17, 0.7);
};

export function zeichneGebaeude(viertel: number, g: Gebaeude, stufe: number): Flaeche[] {
  const s = new Stift(mitte(viertel));
  const [x, y] = eckeVon(g), w = breiteVon(g), c = GRUND[g.farbe];
  const mat = stufe > 0 ? material(c) : (TON.map((t) => misch(t, c, 0.13)) as Material);
  const hell = stufe > 0 ? misch(c, '#ffffff', 0.78) : misch('#d5dfe6', c, 0.12);
  const dunkel = stufe > 0 ? misch(c, '#ffffff', 0.55) : misch('#b7c5cf', c, 0.12);
  const h = g.hoehe;
  s.schatten(x, y, w, w, h, g.form === 'rund' ? w / 2 - 0.001 : 0.35);
  if (g.form === 'giebel') { // Das Dach bleibt immer oben, neue Stockwerke schieben sich darunter.
    const wand = stufe >= 2 ? h + 0.75 : h, dach = stufe > 0 ? ([misch(c, '#ffffff', 0.12), c, misch(c, g.farbe === 'gelb' ? '#e0560b' : '#0b1a4a', 0.26)] as Material) : (['#ffffff', '#e9eff2', '#c6d2da'] as Material);
    haus(s, x, y, w, wand, 'giebel', stufe > 0 ? ([mat[0], misch(c, '#ffffff', 0.42), misch(c, '#ffffff', 0.12)] as Material) : mat, stufe > 0 ? '#ffffff' : hell, stufe > 0 ? misch(c, '#ffffff', 0.8) : dunkel, stufe > 0);
    giebeldach(s, x, y, w, wand, stufe > 0 ? misch(c, '#ffffff', 0.42) : mat[1], dach);
    if (stufe >= 3) muenze(s, x + w / 2, y + w / 2, wand + GIEBEL - 0.12);
    return s.aus;
  }
  let z = haus(s, x, y, w, h, g.form, mat, hell, dunkel, stufe > 0);
  if (stufe > 0 && g.form === 'laden') { s.koerper(x - 0.08, y - 0.08, z, w + 0.16, w + 0.3, 0.18, TON); z += 0.18; }
  if (stufe >= 2) { // Wiederholung geschafft: ein Stockwerk mehr
    const i = 0.2, r = g.form === 'rund' ? (w - 2 * i) / 2 - 0.001 : 0.3;
    s.koerper(x + i, y + i, z, w - 2 * i, w - 2 * i, 0.85, TON, r);
    if (g.form !== 'rund') { s.fenster('l', y + w - i, reihe(x + 0.5, x + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, c, true); s.fenster('r', x + w - i, reihe(y + 0.5, y + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, misch(c, '#0b1a4a', 0.15), true); }
    z += 0.85;
  }
  if (stufe >= 3) muenze(s, x + w / 2, y + w / 2, z);
  return s.aus;
}
export const laternen = [[3.4, 0.6], [3.4, 2.6], [0.6, 3.4], [2.6, 3.4]] as const;
/** Laternen und, wenn alle Gebäude stehen, eine Lichterkette über dem Platz. */
export function zeichneStrasse(k: number, fertig: boolean): Flaeche[] {
  const s = new Stift(mitte(k));
  if (fertig) kette(s);
  for (const [x, y] of laternen) s.lampe(x, y);
  return s.aus;
}
function kette(s: Stift) {
  const pfosten = [[1.3, 1.3], [3.25, 1.3], [3.25, 3.25], [1.3, 3.25]].map(([x, y]) => welt(s.mitte, x, y));
  const farben = ['#ffc800', '#ff5c49', '#ffffff', '#ff9ec4', '#7fddaa'];
  for (const [a, b] of pfosten) s.aus.push({ d: `M${a} ${b}V${b - 30}`, s: '#8a6a4f', sw: 2 });
  pfosten.forEach(([a, b], i) => {
    const [c, d] = pfosten[(i + 1) % 4], tief = 9, bei = (t: number): Punkt => [a + (c - a) * t, b - 30 + (d - b) * t + tief * 4 * t * (1 - t)];
    s.aus.push({ d: `M${a} ${b - 30}Q${(a + c) / 2} ${(b + d) / 2 - 30 + tief * 2} ${c} ${d - 30}`, s: '#3a424d', sw: 0.9 });
    for (let n = 1; n < 6; n++) { const [p, q] = bei(n / 6), f = farben[(n + i) % 5]; s.kreis(p, q + 2, 2.1, f, { licht: misch(f, '#ffffff', 0.35) }); s.schein(p, q + 2, 6.5, 6.5, 0.6); }
  });
}
/** Bodenpunkt und Dachhöhe eines Gebäudes in Weltpunkten, für Tippflächen und Animation. */
export function ortVon(viertel: number, g: Gebaeude, stufe = 0) {
  const [x, y] = eckeVon(g), w = breiteVon(g);
  const [cx, cy] = welt(mitte(viertel), x + w / 2, y + w / 2);
  return { x: cx, y: cy, fuss: cy + (w * E) / 2, hoehe: (g.hoehe + (g.form === 'giebel' ? GIEBEL : 0) + (stufe >= 2 ? 0.85 : 0) + (stufe >= 3 ? 0.3 : 0)) * E };
}
const tiefeVon = (g: Gebaeude) => g.platz[0] + g.platz[1];
export const vonHintenNachVorn = (gs: Gebaeude[]) => [...gs].sort((a, b) => tiefeVon(a) - tiefeVon(b));

/** Neben jedem Viertel liegt ein Park, abwechselnd rechts und links. Hier steht die große Deko. */
export const parkSeite = (k: number) => (k % 2 ? -1 : 1);
/** Wiese, Straßen, Felder und Parks. Ändert sich nur mit dem Belag und der großen Deko. */
export function zeichneBoden(platz: Record<string, string>, belegt: string[] = []): Flaeche[] {
  const aus: Flaeche[] = [];
  const zellen: { m: Punkt; k: number | null; seite: number }[] = [];
  const weg = ABSTAND * E;
  for (let k = -3; k < 9; k++) for (const off of [-2 * weg, 0, 2 * weg]) {
    const m = mitte(((k % 2) + 2) % 2 ? 1 : 0);
    zellen.push({ m: [m[0] + off, 566 - (k * weg) / 2], k: off === 0 && k >= 0 && k < VIERTEL.length ? k : null, seite: VIERTEL[k] && belegt.includes(VIERTEL[k].id) && Math.sign(off) === parkSeite(k) ? parkSeite(k) : 0 });
  }
  for (const { m, k, seite } of zellen.sort((a, b) => a.m[1] - b.m[1])) {
    const s = new Stift(m), h = FELD / 2;
    s.flaeche(s.umriss(-4, -4, 8, 8, 0.01, 1).map((q) => [...q, 0] as [number, number, number]), '#f4fbf6', { s: '#f4fbf6', sw: 1 });
    s.flaeche(s.umriss(-h, -h, FELD, FELD, 0.8).map((q) => [...q, 0] as [number, number, number]), k === null ? '#bfeccb' : '#d9f4df');
    if (k === null) for (const [x, y, g] of [[-2, -1.6, 1.15], [0.3, -2.2, 1], [2.1, -0.9, 1.05], [-0.8, 0.5, 1.15], [1.2, 1.7, 1], [-2.2, 1.9, 0.95]]) if (!seite || Math.hypot(x + seite * 1.83, y - seite * 1.83) > 2.3) s.baum(x, y, g);
    if (k === null) for (const [x, y] of laternen) s.lampe(x, y);
    if (k !== null) {
      const farbe = platz[VIERTEL[k].id];
      s.flaeche(s.umriss(1.35, 1.35, 1.85, 1.85, 0.5).map((q) => [...q, 0] as [number, number, number]), farbe ? misch(farbe, '#ffffff', 0.35) : '#f4fbf6');
    }
    aus.push(...s.aus);
  }
  return aus;
}
type Stelle = Pick<Deko, 'art' | 'farbe' | 'ort'>;
/** Steht im Park neben dem Viertel und braucht dort Platz. */
export const GROSS: Deko['art'][] = ['spielplatz', 'sportplatz', 'teich', 'windrad', 'riesenrad', 'buehne'];
export function zeichneDeko(k: number, d: Stelle): Flaeche[] {
  const s = new Stift(mitte(k)), [x, y] = d.ort, c = GRUND[d.farbe], [a, b] = welt(mitte(k), x, y);
  if (d.art === 'baum') s.baum(x, y, 1.2, c);
  if (d.art === 'laterne') s.lampe(x, y, c, true);
  if (d.art === 'brunnen') {
    s.koerper(x - 0.75, y - 0.75, 0, 1.5, 1.5, 0.28, TON, 0.749);
    s.kreis(a, b - 0.3 * E, 0.62 * E * 1.2, misch(c, '#ffffff', 0.55), {}, 0.62 * E * 0.6);
    s.koerper(x - 0.16, y - 0.16, 0.28, 0.32, 0.32, 0.55, TON, 0.159);
    for (const q of [-1, 1]) s.aus.push({ d: `M${a} ${b - 19}Q${a + q * 6} ${b - 29} ${a + q * 10} ${b - 9}`, s: misch(c, '#ffffff', 0.35), sw: 2.6 });
    s.aus.push({ d: `M${a} ${b - 18}V${b - 27}`, s: misch(c, '#ffffff', 0.55), sw: 3 });
  }
  if (d.art === 'bank') {
    s.schatten(x - 0.6, y - 0.2, 1.2, 0.45, 0.3, 0.1);
    for (const q of [-0.5, 0.38]) s.koerper(x + q, y - 0.12, 0, 0.12, 0.3, 0.24, ['#444b55', '#2a3038', '#1b2027'], 0.03);
    s.koerper(x - 0.6, y - 0.32, 0.24, 1.2, 0.12, 0.5, material(c), 0.05);
    s.koerper(x - 0.6, y - 0.2, 0.24, 1.2, 0.42, 0.11, material(c), 0.05);
  }
  if (d.art === 'beet') {
    s.koerper(x - 0.65, y - 0.65, 0, 1.3, 1.3, 0.12, ['#4fc47e', '#35a865', '#268a51'], 0.4);
    for (const [i, j] of [[-0.35, -0.35], [0.1, -0.4], [0.4, -0.1], [-0.4, 0.1], [0, 0], [0.35, 0.35], [-0.1, 0.42]]) {
      const [p, q] = welt(mitte(k), x + i, y + j, 0.12);
      s.aus.push({ d: `M${p} ${q}V${q - 5}`, s: '#1f8a4d', sw: 1.6 }); s.kreis(p, q - 7, 3.1, c); s.kreis(p, q - 7, 1.1, '#ffffff');
    }
  }
  if (d.art === 'denkmal') {
    s.schatten(x - 0.5, y - 0.5, 1, 1, 0.8, 0.1);
    s.koerper(x - 0.5, y - 0.5, 0, 1, 1, 0.5, TON, 0.12);
    const r = 11, m = b - 0.5 * E - r + 1;
    s.kreis(a + 2.5, m, r, misch(c, '#0b1a4a', 0.24)); s.kreis(a, m, r, c);
    s.aus.push({ d: `M${a - 3.4} ${m - 3}V${m}M${a + 3.4} ${m - 3}V${m}`, s: '#111318', sw: 2.6 });
  }
  if (d.art === 'ballon') {
    s.kreis(a, b, 11, '#0b5a33', { o: 0.14 }, 5);
    const m = b - 78;
    s.aus.push({ d: `M${a - 9} ${m + 16}L${a - 4} ${m + 31}M${a + 9} ${m + 16}L${a + 4} ${m + 31}`, s: '#7a5c44', sw: 1.2 });
    s.schein(a, m, 42, 42, 0.55); s.kreis(a, m, 21, c, { licht: misch(c, '#ffffff', 0.12) }, 22); s.kreis(a, m, 9, misch(c, '#ffffff', 0.6), { licht: '#FFF0B8' }, 22);
    s.aus.push({ d: `M${a - 5} ${m + 30}H${a + 5}V${m + 38}H${a - 5}Z`, f: '#8a6a4f', s: '#8a6a4f', sw: 2 });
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
  NEU[d.art]?.(s, x, y, c, a, b);
  return s.aus;
}

type Punkt3 = [number, number, number];
const eben = (s: Stift, x: number, y: number, w: number, d: number, r: number, f: string, z = 0, extra: Partial<Flaeche> = {}) => s.flaeche(s.umriss(x, y, w, d, r).map((q) => [...q, z] as Punkt3), f, extra);
const NEU: Partial<Record<Deko['art'], (s: Stift, x: number, y: number, c: string, a: number, b: number) => void>> = {
  katze(s, _x, _y, c, a, b) {
    s.kreis(a, b, 8, '#0b5a33', { o: 0.14 }, 2.6);
    s.aus.push({ d: `M${a + 5} ${b - 3}Q${a + 12} ${b - 4} ${a + 9} ${b - 14}`, s: c, sw: 2.6 }, { d: `M${a} ${b - 3.5}V${b - 8}`, s: c, sw: 10 });
    s.kreis(a - 1, b - 15, 5, c);
    s.aus.push({ d: `M${a - 5.6} ${b - 16}L${a - 5} ${b - 22}L${a - 1.6} ${b - 19.4}ZM${a + 3.6} ${b - 16}L${a + 3} ${b - 22}L${a - 0.4} ${b - 19.4}Z`, f: c });
    for (const q of [-2.8, 0.8]) s.kreis(a + q, b - 15.4, 1, '#111318', { licht: '#E9FF8A' });
  },
  fahrraeder(s, x, y, c) {
    eben(s, x - 0.7, y - 0.45, 1.4, 0.95, 0.12, '#d5dde2');
    for (const [i, f] of [c, '#ff5c49', '#ffc800'].entries()) {
      const [p, q] = welt(s.mitte, x - 0.45 + i * 0.45, y + 0.05), r = 4.3;
      s.kreis(p - 5.5, q - r - 1.5, r, 'none', { s: '#2a3038', sw: 1.5 }); s.kreis(p + 5.5, q - r + 1.5, r, 'none', { s: '#2a3038', sw: 1.5 });
      s.aus.push({ d: `M${p - 5.5} ${q - r - 1.5}L${p - 2} ${q - 11}L${p + 4} ${q - 10}L${p} ${q - r}ZM${p + 5.5} ${q - r + 1.5}L${p + 3.4} ${q - 12.5}H${p + 6}M${p - 3.6} ${q - 12.5}H${p - 0.6}`, s: f, sw: 1.8 });
    }
  },
  wagen(s, x, y, c) {
    s.schatten(x - 0.75, y - 0.42, 1.5, 0.85, 0.8, 0.15);
    for (const q of [-0.5, 0.36]) { const [p, r] = welt(s.mitte, x + q + 0.07, y + 0.45, 0.13); s.kreis(p, r, 3.6, '#2a3038', {}, 4.4); s.kreis(p, r, 1.3, '#ffffff', {}, 1.7); }
    s.koerper(x - 0.75, y - 0.42, 0.16, 1.5, 0.85, 0.85, material(c), 0.16);
    s.fenster('l', y + 0.43, [x - 0.5], [0.52], 0.75, 0.32, '#ffffff', true);
    s.flaeche([[x - 0.58, y + 0.43, 0.96], [x + 0.34, y + 0.43, 0.96], [x + 0.34, y + 0.8, 0.8], [x - 0.58, y + 0.8, 0.8]], '#ffffff');
    s.flaeche([[x - 0.35, y + 0.43, 0.96], [x - 0.12, y + 0.43, 0.96], [x - 0.12, y + 0.8, 0.8], [x - 0.35, y + 0.8, 0.8]], c);
    s.flaeche([[x + 0.11, y + 0.43, 0.96], [x + 0.34, y + 0.43, 0.96], [x + 0.34, y + 0.8, 0.8], [x + 0.11, y + 0.8, 0.8]], c);
    const [p, q] = welt(s.mitte, x + 0.2, y - 0.1, 1.01);
    s.aus.push({ d: `M${p - 4} ${q - 9}H${p + 4}L${p} ${q + 1}Z`, f: '#d99a4e' }); s.kreis(p, q - 11.5, 4.8, c === '#ff9ec4' ? '#ffffff' : '#ff9ec4'); s.kreis(p - 1.4, q - 13, 1.6, '#ffffff');
    const [g, h] = welt(s.mitte, x, y + 0.9); s.schein(g, h, 26, 13, 0.8);
  },
  markt(s, x, y, c) {
    s.schatten(x - 0.7, y - 0.45, 1.4, 0.9, 0.9, 0.1);
    for (const [i, j] of [[-0.68, -0.4], [0.6, -0.4], [-0.68, 0.36], [0.6, 0.36]]) s.koerper(x + i, y + j, 0, 0.07, 0.07, 1.05, ['#a98564', '#8a6a4f', '#6d523c'], 0.02);
    s.koerper(x - 0.62, y - 0.1, 0, 1.24, 0.45, 0.42, ['#c9a37e', '#a98564', '#8a6a4f'], 0.05);
    for (const [i, f] of ['#ff5c49', '#ffc800', '#35a865', '#ff5c49', '#ffc800'].entries()) { const [p, q] = welt(s.mitte, x - 0.48 + i * 0.24, y + 0.1, 0.46); s.kreis(p, q - 1.6, 2.7, f); }
    for (let i = 0; i < 6; i++) s.flaeche([[x - 0.8 + i * 0.27, y - 0.55, 1.35], [x - 0.53 + i * 0.27, y - 0.55, 1.35], [x - 0.53 + i * 0.27, y + 0.6, 1.0], [x - 0.8 + i * 0.27, y + 0.6, 1.0]], i % 2 ? '#ffffff' : c);
    const [g, h] = welt(s.mitte, x, y + 0.7); s.schein(g, h - 4, 25, 13, 0.75);
  },
  cafe(s, x, y, c, a, b) {
    s.kreis(a, b, 15, '#0b5a33', { o: 0.12 }, 7.5);
    for (const [i, j] of [[-0.55, 0.05], [0.05, -0.55], [0.5, 0.1], [0.1, 0.5]]) s.koerper(x + i - 0.13, y + j - 0.13, 0, 0.26, 0.26, 0.24, TON, 0.129);
    s.koerper(x - 0.3, y - 0.3, 0.32, 0.6, 0.6, 0.07, TON, 0.299);
    s.aus.push({ d: `M${a} ${b}V${b - 30}`, s: '#8a6a4f', sw: 2 });
    const o = b - 35, w = 17;
    s.aus.push({ d: `M${a - w} ${o + 9}Q${a} ${o + 18} ${a + w} ${o + 9}L${a} ${o - 3}Z`, f: c, s: c, sw: 1.5 }, { d: `M${a - 6} ${o + 13}Q${a} ${o + 14.5} ${a + 6} ${o + 13}L${a} ${o - 3}Z`, f: '#ffffff' });
    s.schein(a, b - 12, 20, 13, 0.7);
  },
  spielplatz(s, x, y, c) {
    eben(s, x - 1.35, y - 1.35, 2.7, 2.7, 0.5, '#f5dfa6');
    s.koerper(x - 1, y - 0.95, 0, 0.62, 0.62, 1.05, material(c), 0.08);
    s.flaeche([[x - 1.1, y - 1.05, 1.05], [x - 0.69, y - 0.64, 1.75], [x - 0.28, y - 0.23, 1.05], [x - 1.1, y - 0.23, 1.05]], '#0a55f5');
    s.flaeche([[x - 0.38, y - 0.9, 0.98], [x - 0.38, y - 0.4, 0.98], [x + 0.75, y - 0.4, 0.06], [x + 0.75, y - 0.9, 0.06]], '#ffc800', { s: '#ffc800', sw: 1.5 });
    const p = (i: number, j: number, z: number) => s.p(x + i, y + j, z), holz = { s: '#8a6a4f', sw: 2.4 };
    s.aus.push({ d: `M${p(-0.75, 0.55, 0)}L${p(-0.75, 0.75, 1.15)}L${p(-0.75, 0.95, 0)}M${p(0.65, 0.55, 0)}L${p(0.65, 0.75, 1.15)}L${p(0.65, 0.95, 0)}M${p(-0.75, 0.75, 1.15)}L${p(0.65, 0.75, 1.15)}`, ...holz });
    for (const q of [-0.45, 0.12]) s.aus.push({ d: `M${p(q, 0.75, 1.12)}L${p(q, 0.75, 0.35)}M${p(q + 0.26, 0.75, 1.12)}L${p(q + 0.26, 0.75, 0.35)}`, s: '#3a424d', sw: 0.9 }, { d: `M${p(q - 0.03, 0.75, 0.33)}L${p(q + 0.29, 0.75, 0.33)}`, s: '#ff5c49', sw: 3 });
    s.lampe(x + 1.2, y + 1.15);
  },
  sportplatz(s, x, y, c) {
    eben(s, x - 1.5, y - 1.05, 3, 2.1, 0.12, misch(c, '#0b1a4a', 0.12));
    for (const i of [-1.5, -0.5, 0.5]) eben(s, x + i, y - 1.05, 0.5, 2.1, 0.02, misch(c, '#ffffff', 0.08));
    const p = (i: number, j: number, z = 0) => s.p(x + i, y + j, z), weiss = { s: '#ffffff', sw: 1.3 }, [a, b] = welt(s.mitte, x, y);
    s.aus.push({ d: `M${p(-1.38, -0.93)}L${p(1.38, -0.93)}L${p(1.38, 0.93)}L${p(-1.38, 0.93)}ZM${p(0, -0.93)}L${p(0, 0.93)}`, ...weiss });
    s.kreis(a, b, 9, 'none', weiss, 4.5);
    for (const i of [-1.38, 1.38]) s.aus.push({ d: `M${p(i, -0.35)}L${p(i, -0.35, 0.5)}L${p(i, 0.35, 0.5)}L${p(i, 0.35)}`, s: '#ffffff', sw: 2.2 });
    s.kreis(a + 9, b + 1, 2.6, '#ffffff'); s.kreis(a + 9, b + 1, 1, '#111318');
    s.lampe(x - 1.4, y - 1.2, '#dfe9ff', true); s.lampe(x + 1.45, y + 1.15, '#dfe9ff', true);
  },
  teich(s, x, y, c, a, b) {
    eben(s, x - 1.4, y - 1.2, 2.8, 2.4, 1.1, '#eadfb4'); eben(s, x - 1.22, y - 1.02, 2.44, 2.04, 0.95, misch(c, '#ffffff', 0.42));
    s.aus.push({ d: `M${a - 14} ${b - 5}h10M${a + 6} ${b + 7}h11M${a - 4} ${b + 1}h6`, s: '#ffffff', sw: 1.8, o: 0.75 });
    s.kreis(a + 9, b - 6, 5, '#fff3c9', { nurNachts: true, o: 0.75 }, 2.6);
    for (const [i, j, r] of [[-10, 3, 1], [4, -6, -1], [13, 1, 1]]) {
      const p = a + i, q = b + j; s.aus.push({ d: `M${p - 4 * r} ${q}h${7 * r}`, s: '#ffffff', sw: 5.4 }); s.kreis(p + 4 * r, q - 5, 2.7, i < 0 ? '#1f8a4d' : '#ffffff'); s.aus.push({ d: `M${p + 6.2 * r} ${q - 5}h${2.6 * r}`, s: '#ff9a1f', sw: 1.9 });
    }
    for (const [i, h] of [[-27, 12], [-24, 16], [-21, 11], [24, 13], [27, 10]]) s.aus.push({ d: `M${a + i} ${b + 4}v${-h}`, s: '#1f8a4d', sw: 1.6 }, { d: `M${a + i} ${b + 4 - h}v-3.5`, s: '#8a6a4f', sw: 2.8 });
  },
  windrad(s, x, y, _c, a, b) {
    eben(s, x - 0.6, y - 0.6, 1.2, 1.2, 0.59, '#e9eff2');
    s.aus.push({ d: `M${a - 3} ${b}L${a - 1.6} ${b - 56}H${a + 1.6}L${a + 3} ${b}Z`, f: '#ffffff', s: '#8fa1af', sw: 1 }, { d: `M${a} ${b}L${a} ${b - 56}H${a + 1.6}L${a + 3} ${b}Z`, f: '#d3dde4' });
    s.baum(x + 1.1, y + 0.5, 0.9); s.baum(x - 0.4, y + 1.3, 0.8); s.baum(x - 1.2, y - 0.7, 0.95);
  },
  riesenrad(s, x, y, c, a, b) {
    s.koerper(x - 0.9, y - 0.55, 0, 1.8, 1.1, 0.16, material(c), 0.2);
    s.aus.push({ d: `M${a - 15} ${b + 3}L${a} ${b - 36}L${a + 15} ${b + 3}`, s: '#3a424d', sw: 3 });
    s.schein(a, b - 2, 34, 15, 0.7);
  },
  buehne(s, x, y, c) {
    s.koerper(x - 1.2, y - 1, 0, 2.4, 1.8, 0.28, ['#5a6472', '#3a424d', '#2a3038'], 0.12);
    s.koerper(x - 1.15, y - 1, 0.28, 2.3, 0.16, 1.35, material(c), 0.03);
    s.koerper(x - 1.15, y - 0.84, 0.28, 0.16, 1.5, 1.35, material(c), 0.03);
    const p = (i: number, j: number, z: number) => s.p(x + i, y + j, z);
    for (const [i, f] of ['#ffc800', '#7fddaa', '#ff9ec4'].entries()) s.aus.push({ d: `M${p(-0.7 + i * 0.75, 0.7, 1.75)}L${p(-1.05 + i * 0.75, -0.1, 0.3)}L${p(-0.4 + i * 0.75, 0.3, 0.3)}Z`, f, o: 0.4, nurNachts: true });
    const [g, h] = welt(s.mitte, x - 0.1, y - 0.1, 0.28);
    s.aus.push({ d: `M${g} ${h}V${h - 13}M${g - 3} ${h}h6`, s: '#dbe4ea', sw: 1.6 }); s.kreis(g, h - 14.5, 2.4, '#111318', { s: '#dbe4ea', sw: 1 });
    for (const [i, j] of [[-0.95, 0.5], [0.85, 0.5]]) { s.koerper(x + i, y + j - 0.2, 0.28, 0.34, 0.34, 0.62, ['#3a424d', '#1b2027', '#111318'], 0.04); }
    s.aus.push({ d: `M${p(-1.1, 0.75, 0.28)}L${p(-1.1, 0.75, 1.8)}L${p(1.15, 0.75, 1.8)}L${p(1.15, 0.75, 0.28)}`, s: '#8a96a0', sw: 2 });
    for (const i of [-0.7, 0.05, 0.8]) { const [q, r] = welt(s.mitte, x + i, y + 0.75, 1.72); s.kreis(q, r, 2.8, '#dbe4ea', { licht: '#FFF3C9' }); s.schein(q, r, 9); }
  },
};
/** Der drehbare Teil von Riesenrad und Windrad, um den Nullpunkt gezeichnet. hoch: Höhe der Achse über dem Boden. */
export const DREHT: Partial<Record<Deko['art'], { hoch: number; r: number; dauer: number }>> = { riesenrad: { hoch: 36, r: 34, dauer: 26000 }, windrad: { hoch: 57, r: 30, dauer: 6000 } };
export function zeichneRad(art: Deko['art'], farbe: Farbname): Flaeche[] {
  const s = new Stift([0, 0]), c = GRUND[farbe];
  if (art === 'windrad') {
    for (const w of [0, 120, 240]) { const p = (r: number, g: number) => { const q = ((w + g) * Math.PI) / 180; return `${(r * Math.sin(q)).toFixed(1)} ${(-r * Math.cos(q)).toFixed(1)}`; }; s.aus.push({ d: `M0 0L${p(8, 20)}L${p(28, 0)}Z`, f: '#ffffff', s: '#7f93a3', sw: 1.2 }, { d: `M${p(21, 0)}L${p(27, 0)}`, s: '#ff5c49', sw: 2.6 }); }
    s.kreis(0, 0, 3, c);
    return s.aus;
  }
  const n = 8, r = 26, farben = ['#ffc800', '#ff5c49', '#7fddaa', '#ff9ec4', '#7fa6ff'];
  s.schein(0, 0, 34, 34, 0.45);
  s.kreis(0, 0, r, 'none', { s: '#ffffff', sw: 3.2, licht: '#FFF3C9' }); s.kreis(0, 0, r * 0.55, 'none', { s: '#ffffff', sw: 1.4 });
  for (let i = 0; i < n; i++) { const w = (i * 2 * Math.PI) / n, x = Math.cos(w), y = Math.sin(w); s.aus.push({ d: `M0 0L${(x * r).toFixed(1)} ${(y * r).toFixed(1)}`, s: '#dbe4ea', sw: 1.3 }); }
  for (let i = 0; i < n; i++) { const w = (i * 2 * Math.PI) / n, x = Math.cos(w) * r, y = Math.sin(w) * r, f = farben[i % 5]; s.kreis(x, y, 4.8, f, { s: misch(f, '#0b1a4a', 0.2), sw: 1, licht: misch(f, '#ffffff', 0.2) }); }
  s.kreis(0, 0, 4, c);
  return s.aus;
}
/** Deko auf einem Dach. Steht erst, wenn das Gebäude steht. */
export function zeichneDach(k: number, g: Gebaeude, stufe: number, art: Deko['art'], farbe: Farbname): Flaeche[] {
  const s = new Stift(mitte(k)), [ex, ey] = eckeVon(g), w = breiteVon(g), x = ex + w / 2, y = ey + w / 2, c = GRUND[farbe];
  const z = g.hoehe + (g.form === 'laden' ? 0.18 : 0) + (stufe >= 2 ? 0.85 : 0), h = stufe >= 2 ? w / 2 - 0.26 : g.form === 'stufen' ? w / 2 - 0.3 : w / 2 - 0.08;
  if (art === 'fahne') {
    const [a, b] = welt(s.mitte, x - h * 0.55, y - h * 0.55, z);
    s.aus.push({ d: `M${a} ${b}V${b - 30}`, s: '#8a96a0', sw: 1.8 }, { d: `M${a + 1} ${b - 30}Q${a + 7} ${b - 34} ${a + 12} ${b - 30}T${a + 22} ${b - 30}V${b - 17}Q${a + 17} ${b - 14} ${a + 12} ${b - 17}T${a + 1} ${b - 17}Z`, f: c });
    s.kreis(a, b - 31, 1.9, '#ffc800'); s.kreis(a + 11, b - 23.6, 3.4, '#ffffff');
  }
  if (art === 'dachgarten') {
    s.koerper(x - h, y - h, z, 2 * h, 2 * h, 0.09, ['#4fc47e', '#35a865', '#268a51'], 0.2);
    for (const [i, j, f] of [[-0.6, -0.6, '#1fb267'], [0.62, -0.55, c], [-0.6, 0.6, c], [0.6, 0.62, '#1fb267']] as const) { const [a, b] = welt(s.mitte, x + i * h, y + j * h, z + 0.09); s.aus.push({ d: `M${a} ${b}v-5`, s: '#8a6a4f', sw: 1.6 }); s.kreis(a, b - 8, 4.6, f); s.kreis(a - 1.2, b - 9.4, 2.2, misch(f, '#ffffff', 0.35)); }
    if (stufe >= 3) muenze(s, x, y, z + 0.09);
  }
  if (art === 'solar') {
    const feld = (i: number, j: number) => { s.flaeche([[x + i - 0.24, y + j - 0.2, z + 0.34], [x + i + 0.24, y + j - 0.2, z + 0.34], [x + i + 0.24, y + j + 0.2, z + 0.06], [x + i - 0.24, y + j + 0.2, z + 0.06]], '#1b3f9c', { s: '#dbe4ea', sw: 1 }); s.aus.push({ d: `M${s.p(x + i, y + j - 0.2, z + 0.34)}L${s.p(x + i, y + j + 0.2, z + 0.06)}M${s.p(x + i - 0.24, y + j, z + 0.2)}L${s.p(x + i + 0.24, y + j, z + 0.2)}`, s: '#7fa6ff', sw: 0.8 }); };
    const q = h * 0.62; feld(-q, -q); feld(q, -q); if (stufe < 3) feld(0, 0); feld(-q, q); feld(q, q);
  }
  return s.aus;
}
/** Auto oder Bus auf der Straße, um den Nullpunkt. achse: Straßenrichtung, vor: 1 fährt nach unten. */
export function zeichneAuto(achse: 'x' | 'y', vor: 1 | -1, farbe: Farbname, bus: boolean): Flaeche[] {
  const s = new Stift([0, 0]), l = bus ? 1.15 : 0.74, b = 0.36, mat = material(GRUND[farbe]), glas = '#dfe9ff';
  const k = (u: number, v: number, z: number, lu: number, lv: number, h: number, m: Material, r: number) => (achse === 'x' ? s.koerper(u, v, z, lu, lv, h, m, r) : s.koerper(v, u, z, lv, lu, h, m, r));
  const f = (vorn: boolean, von: number[], z: number, w: number, h: number, fest: number) => s.fenster((achse === 'x') === vorn ? 'r' : 'l', fest, von, [z], w, h, glas, bus);
  eben(s, -0.42, -0.42, 0.84, 0.84, 0.4, '#0b5a33', 0, { o: 0.1 });
  k(-l / 2, -b / 2, 0.06, l, b, bus ? 0.52 : 0.2, mat, 0.08);
  if (bus) { f(false, [-0.46, -0.22, 0.02, 0.26], 0.3, 0.16, 0.18, b / 2); f(true, [-0.12], 0.3, 0.24, 0.18, l / 2); }
  else { const c = -vor * 0.05; k(c - 0.2, -b / 2 + 0.03, 0.26, 0.4, b - 0.06, 0.16, [mat[0], glas, '#b9c8ee'], 0.07); }
  const p = (u: number, v: number, z: number) => (achse === 'x' ? welt([0, 0], u, v, z) : welt([0, 0], v, u, z));
  // Scheinwerfer leuchten nach vorn, Rücklichter nach hinten.
  const [a, c] = p(vor * (l / 2 + 0.62), 0, 0), [q, w] = p(vor * l / 2, 0, 0.14);
  s.aus.push({ d: `M${p(vor * l / 2, -0.12, 0.05).join(' ')}L${p(vor * (l / 2 + 1), -0.34, 0).join(' ')}L${p(vor * (l / 2 + 1), 0.34, 0).join(' ')}L${p(vor * l / 2, 0.12, 0.05).join(' ')}Z`, f: '#FFE9A8', o: 0.28, nurNachts: true });
  s.schein(a, c, 13, 6.5, 0.8); s.kreis(q, w, 1.7, vor === 1 ? '#FFF3C9' : '#FF5C49', { nurNachts: true });
  return s.aus;
}

/** Der Bahnhof am Stadtrand. Von hier fährt man zu den Städten der Freunde. */
export const BAHNHOF: Punkt = [318, 622];
export function zeichneBahnhof(): Flaeche[] {
  const s = new Stift(BAHNHOF);
  eben(s, -2.1, -2.1, 4.2, 4.2, 0.6, '#f4fbf6');
  // Gleis und Zug
  eben(s, 1.05, -2.1, 0.75, 4.2, 0.05, '#d5dde2');
  for (const q of [1.22, 1.56]) s.flaeche([[q, -2.1, 0], [q + 0.06, -2.1, 0], [q + 0.06, 2.1, 0], [q, 2.1, 0]], '#8a96a0');
  // Empfangsgebäude mit Uhrturm
  s.schatten(-1.75, -1.5, 1.5, 2.9, 1.2);
  s.koerper(-1.75, -1.5, 0, 1.5, 2.9, 1.15, TON, 0.12);
  s.fenster('r', -0.25, [-1.25, -0.65, 0.95], [0.2], 0.36, 0.55, misch('#0a55f5', '#ffffff', 0.45), true);
  s.koerper(-1.85, -1.6, 1.15, 1.75, 3.1, 0.2, material('#ff5c49'), 0.12);
  s.koerper(-1.55, 0.05, 1.35, 1, 1, 1.25, TON, 0.1);
  s.koerper(-1.65, -0.05, 2.6, 1.2, 1.2, 0.2, material('#ff5c49'), 0.12);
  const [u, v] = welt(BAHNHOF, -0.55, 0.55, 2.05);
  s.kreis(u, v, 5.4, '#111318', {}, 6.2); s.kreis(u, v, 4, '#ffffff', { licht: '#FFF3C9' }, 4.8); s.aus.push({ d: `M${u} ${v - 2.8}V${v}L${u + 2} ${v + 1}`, s: '#111318', sw: 1.3 });
  s.schatten(1.08, -1.5, 0.66, 2.7, 0.7, 0.2);
  s.koerper(1.08, -1.5, 0.1, 0.66, 2.7, 0.72, material('#0a55f5'), 0.2);
  s.fenster('r', 1.74, [-1.2, -0.72, -0.24, 0.24, 0.72], [0.42], 0.3, 0.24, '#dfe9ff', true);
  s.fenster('l', 1.2, [1.2], [0.42], 0.4, 0.24, '#ffffff', true);
  s.lampe(-0.2, 1.75); s.lampe(-1.9, -1.8);
  return s.aus;
}

/** Der gemeinsame Park. teil: 0 bis 12, mit jedem Schritt kommt etwas dazu. */
export function zeichnePark(teil: number): Flaeche[] {
  const s = new Stift([150, 104]);
  s.koerper(-3.7, -3.7, -0.35, 7.4, 7.4, 0.35, ['#a9e3b8', '#7fcf97', '#5fb87c'], 0.9);
  const dinge: [number, () => void][] = [
    [1, () => eben(s, -0.45, -3.7, 0.9, 7.4, 0.1, '#f4fbf6')], [2, () => eben(s, -3.7, -0.45, 7.4, 0.9, 0.1, '#f4fbf6')],
    [3, () => s.baum(-2.6, -2.6, 1.3)], [4, () => s.baum(2.6, -2.5, 1.2, '#ff9ec4')], [9, () => s.baum(-1.5, -2.7, 1.1, '#12a35c')],
    [5, () => { s.koerper(-0.95, -0.95, 0, 1.9, 1.9, 0.3, TON, 0.949); const [a, b] = welt([150, 104], 0, 0, 0.32); s.kreis(a, b, 19, '#8db6ff', {}, 9.5); s.aus.push({ d: `M${a} ${b}V${b - 20}M${a} ${b - 18}Q${a - 7} ${b - 28} ${a - 12} ${b - 4}M${a} ${b - 18}Q${a + 7} ${b - 28} ${a + 12} ${b - 4}`, s: '#dfe9ff', sw: 3 }); }],
    [6, () => s.baum(-2.7, 1.6, 1.25, '#ff9ec4')], [10, () => s.baum(1.6, -1.7, 1, '#1fb267')],
    [7, () => { s.koerper(1.2, 0.75, 0.24, 1.4, 0.45, 0.12, material('#ff5c49'), 0.05); }], [8, () => { s.koerper(-2.3, 0.75, 0.24, 1.4, 0.45, 0.12, material('#0a55f5'), 0.05); }],
    [11, () => { s.koerper(1.3, 1.7, 0, 1.3, 1.3, 0.14, ['#4fc47e', '#35a865', '#268a51'], 0.4); for (const [i, j] of [[1.6, 2], [2.1, 1.95], [1.7, 2.5], [2.25, 2.45], [1.95, 2.25]]) { const [a, b] = welt([150, 104], i, j, 0.14); s.kreis(a, b - 5, 3.6, '#ffc800'); } }],
    [12, () => { muenze(s, 0, 0, 1.1, 0.5); }],
  ];
  // Reihenfolge der Liste ist hinten nach vorn, die Zahl sagt, ab wann es steht.
  for (const [ab, f] of dinge) if (teil >= ab) f();
  return s.aus;
}
