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

function fensterreihen(s: Stift, x: number, y: number, w: number, von: number, bis: number, licht: string, schattenlicht: string) {
  const z = reihe(von + 0.38, bis - 0.45, 0.62);
  s.fenster('l', y + w, reihe(x + 0.34, x + w - 0.5, 0.52), z, 0.24, 0.28, licht);
  s.fenster('r', x + w, reihe(y + 0.34, y + w - 0.5, 0.52), z, 0.24, 0.28, schattenlicht);
}
/** Zeichnet den Grundbau und gibt die Höhe zurück, auf der das nächste Stockwerk aufsetzt. */
function haus(s: Stift, x: number, y: number, w: number, h: number, form: Gebaeude['form'], mat: Material, licht: string, schattenlicht: string): number {
  if (form === 'rund') { s.koerper(x, y, 0, w, w, h, mat, w / 2 - 0.001); return h; }
  if (form === 'saeulen') { // Sockel, Säulen vor dunkler Wand, Dachplatte
    s.koerper(x - 0.1, y - 0.1, 0, w + 0.2, w + 0.2, 0.2, TON, 0.2);
    s.koerper(x + 0.22, y + 0.22, 0.2, w - 0.44, w - 0.44, h - 0.5, [mat[0], mat[2], mat[2]], 0.2);
    for (const q of [0.04, 0.5, 0.96, 1.42]) if (q < 1.4) s.koerper(x + w - 0.29, y + q, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
    for (const q of [0.04, 0.5, 0.96, 1.42]) s.koerper(x + q, y + w - 0.29, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
    s.koerper(x - 0.08, y - 0.08, h - 0.3, w + 0.16, w + 0.16, 0.3, mat, 0.25);
    return h;
  }
  if (form === 'stufen') { // Turm, der sich nach oben verjüngt
    const unten = h * 0.58, i = 0.24;
    s.koerper(x, y, 0, w, w, unten, mat); fensterreihen(s, x, y, w, 0, unten, licht, schattenlicht);
    s.koerper(x + i, y + i, unten, w - 2 * i, w - 2 * i, h - unten, mat, 0.3); fensterreihen(s, x + i - 0.05, y + i - 0.05, w - 2 * i + 0.05, unten - 0.1, h, licht, schattenlicht);
    return h;
  }
  s.koerper(x, y, 0, w, w, h, mat, form === 'giebel' ? 0.06 : 0.35);
  if (form === 'laden') {
    s.fenster('l', y + w, [x + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), licht);
    s.fenster('r', x + w, [y + 0.32], [0.14], w - 0.64, Math.min(0.5, h - 0.35), schattenlicht);
  } else fensterreihen(s, x, y, w, 0, h, licht, schattenlicht);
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

/** Profi-Aufgabe geschafft: der Groschen auf dem Dach. */
const muenze = (s: Stift, x: number, y: number, z: number, r = 0.42) => s.koerper(x - r, y - r, z, 2 * r, 2 * r, 0.3, material('#ffc800'), r - 0.001);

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
    haus(s, x, y, w, wand, 'giebel', stufe > 0 ? ([mat[0], misch(c, '#ffffff', 0.42), misch(c, '#ffffff', 0.12)] as Material) : mat, stufe > 0 ? '#ffffff' : hell, stufe > 0 ? misch(c, '#ffffff', 0.8) : dunkel);
    giebeldach(s, x, y, w, wand, stufe > 0 ? misch(c, '#ffffff', 0.42) : mat[1], dach);
    if (stufe >= 3) muenze(s, x + w / 2, y + w / 2, wand + GIEBEL - 0.12);
    return s.aus;
  }
  let z = haus(s, x, y, w, h, g.form, mat, hell, dunkel);
  if (stufe > 0 && g.form === 'laden') { s.koerper(x - 0.08, y - 0.08, z, w + 0.16, w + 0.3, 0.18, TON); z += 0.18; }
  if (stufe >= 2) { // Wiederholung geschafft: ein Stockwerk mehr
    const i = 0.2, r = g.form === 'rund' ? (w - 2 * i) / 2 - 0.001 : 0.3;
    s.koerper(x + i, y + i, z, w - 2 * i, w - 2 * i, 0.85, TON, r);
    if (g.form !== 'rund') { s.fenster('l', y + w - i, reihe(x + 0.5, x + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, c); s.fenster('r', x + w - i, reihe(y + 0.5, y + w - 0.7, 0.45), [z + 0.28], 0.22, 0.3, misch(c, '#0b1a4a', 0.15)); }
    z += 0.85;
  }
  if (stufe >= 3) muenze(s, x + w / 2, y + w / 2, z);
  return s.aus;
}
/** Bodenpunkt und Dachhöhe eines Gebäudes in Weltpunkten, für Tippflächen und Animation. */
export function ortVon(viertel: number, g: Gebaeude, stufe = 0) {
  const [x, y] = eckeVon(g), w = breiteVon(g);
  const [cx, cy] = welt(mitte(viertel), x + w / 2, y + w / 2);
  return { x: cx, y: cy, fuss: cy + (w * E) / 2, hoehe: (g.hoehe + (g.form === 'giebel' ? GIEBEL : 0) + (stufe >= 2 ? 0.85 : 0) + (stufe >= 3 ? 0.3 : 0)) * E };
}
const tiefeVon = (g: Gebaeude) => g.platz[0] + g.platz[1];
export const vonHintenNachVorn = (gs: Gebaeude[]) => [...gs].sort((a, b) => tiefeVon(a) - tiefeVon(b));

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
      s.flaeche(s.umriss(1.35, 1.35, 1.85, 1.85, 0.5).map((q) => [...q, 0] as [number, number, number]), farbe ? misch(farbe, '#ffffff', 0.35) : '#f4fbf6');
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
    s.kreis(a, m, 21, c, {}, 22); s.kreis(a, m, 9, misch(c, '#ffffff', 0.6), {}, 22);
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
  return s.aus;
}

/** Der Bahnhof am Stadtrand. Von hier fährt man zu den Städten der Freunde. */
export const BAHNHOF: Punkt = [318, 622];
export function zeichneBahnhof(): Flaeche[] {
  const s = new Stift(BAHNHOF), eben = (x: number, y: number, w: number, d: number, r: number) => s.umriss(x, y, w, d, r).map((q) => [...q, 0] as [number, number, number]);
  s.flaeche(eben(-2.1, -2.1, 4.2, 4.2, 0.6), '#f4fbf6');
  // Gleis und Zug
  s.flaeche(eben(1.05, -2.1, 0.75, 4.2, 0.05), '#d5dde2');
  for (const q of [1.22, 1.56]) s.flaeche([[q, -2.1, 0], [q + 0.06, -2.1, 0], [q + 0.06, 2.1, 0], [q, 2.1, 0]], '#8a96a0');
  // Empfangsgebäude mit Uhrturm
  s.schatten(-1.75, -1.5, 1.5, 2.9, 1.2);
  s.koerper(-1.75, -1.5, 0, 1.5, 2.9, 1.15, TON, 0.12);
  s.fenster('r', -0.25, [-1.25, -0.65, 0.95], [0.2], 0.36, 0.55, misch('#0a55f5', '#ffffff', 0.45));
  s.koerper(-1.85, -1.6, 1.15, 1.75, 3.1, 0.2, material('#ff5c49'), 0.12);
  s.koerper(-1.55, 0.05, 1.35, 1, 1, 1.25, TON, 0.1);
  s.koerper(-1.65, -0.05, 2.6, 1.2, 1.2, 0.2, material('#ff5c49'), 0.12);
  const [u, v] = welt(BAHNHOF, -0.55, 0.55, 2.05);
  s.kreis(u, v, 5.4, '#111318', {}, 6.2); s.kreis(u, v, 4, '#ffffff', {}, 4.8); s.aus.push({ d: `M${u} ${v - 2.8}V${v}L${u + 2} ${v + 1}`, s: '#111318', sw: 1.3 });
  s.schatten(1.08, -1.5, 0.66, 2.7, 0.7, 0.2);
  s.koerper(1.08, -1.5, 0.1, 0.66, 2.7, 0.72, material('#0a55f5'), 0.2);
  s.fenster('r', 1.74, [-1.2, -0.72, -0.24, 0.24, 0.72], [0.42], 0.3, 0.24, '#dfe9ff');
  s.fenster('l', 1.2, [1.2], [0.42], 0.4, 0.24, '#ffffff');
  return s.aus;
}

/** Der gemeinsame Park. teil: 0 bis 12, mit jedem Schritt kommt etwas dazu. */
export function zeichnePark(teil: number): Flaeche[] {
  const s = new Stift([150, 104]), eben = (x: number, y: number, w: number, d: number, r: number, f: string) => s.flaeche(s.umriss(x, y, w, d, r).map((q) => [...q, 0] as [number, number, number]), f);
  s.koerper(-3.7, -3.7, -0.35, 7.4, 7.4, 0.35, ['#a9e3b8', '#7fcf97', '#5fb87c'], 0.9);
  const dinge: [number, () => void][] = [
    [1, () => eben(-0.45, -3.7, 0.9, 7.4, 0.1, '#f4fbf6')], [2, () => eben(-3.7, -0.45, 7.4, 0.9, 0.1, '#f4fbf6')],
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
