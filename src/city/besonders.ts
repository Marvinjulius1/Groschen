/**
 * Was jedes Gebäude unverwechselbar macht: Schilder, Türme, Kräne und Dinge vor der Tür.
 * Neues Gebäude? Einfach unter seiner Kennung aus stadt.json eine Zeichnung ergänzen. Ohne Eintrag bleibt es ein schlichtes Haus.
 */
import type { Gebaeude } from '@/content/typen';
import { material, misch, Stift, TON, welt, type Flaeche, type Material, type Punkt } from './stift';

const W = '#ffffff', S = '#1b2333', GRAU = '#5a6472', HOLZ = '#a9774f', GELB = '#ffc800', ROT = '#ff5c49', BLAU = '#0a55f5', GRUEN = '#00b25b', ROSA = '#ff9ec4', HIMMEL = '#8fc0ff';
const DUNKEL: Material = ['#5a6472', '#3a424d', '#2a3038'];
/** Punkt auf einer Wand: a läuft nach rechts, z nach oben. */
type Wand = (a: number, z: number) => string;
/** l und r: linke und rechte Wand, a von 0 bis w. vorn: gerundete Front, a von -1 bis 1. z: Oberkante mit allen Stockwerken. */
interface Bau { s: Stift; x: number; y: number; w: number; /** Die ganze Front, wenn das Haus breiter geworden ist. */ front: { x: number; y: number; w: number }; h: number; z: number; c: string; stufe: number; l: Wand; r: Wand; vorn: Wand }

const eck = (s: Stift, p: Wand, pts: Punkt[], f: string, extra: Partial<Flaeche> = {}) => s.aus.push({ d: `M${pts.map((q) => p(...q)).join('L')}Z`, f, ...extra });
const strich = (s: Stift, p: Wand, pts: Punkt[], farbe: string, sw = 1.6, extra: Partial<Flaeche> = {}) => s.aus.push({ d: `M${pts.map((q) => p(...q)).join('L')}`, s: farbe, sw, ...extra });
const feld = (s: Stift, p: Wand, a: number, z: number, b: number, h: number, f: string, extra: Partial<Flaeche> = {}) => eck(s, p, [[a, z], [a + b, z], [a + b, z + h], [a, z + h]], f, extra);
const bogen = (a: number, z: number, r: number, von = 0, bis = 360, n = 14): Punkt[] => Array.from({ length: n + 1 }, (_, i) => { const w = ((von + ((bis - von) * i) / n) * Math.PI) / 180; return [a + r * Math.cos(w), z + r * Math.sin(w)]; });
const scheibe = (s: Stift, p: Wand, a: number, z: number, r: number, f: string, extra: Partial<Flaeche> = {}) => eck(s, p, bogen(a, z, r).slice(0, -1), f, extra);
/** Leuchtendes Schild mit Rahmen. */
const schild = (s: Stift, p: Wand, a: number, z: number, b: number, h: number, f = W, rand = S) => feld(s, p, a, z, b, h, f, { s: rand, sw: 1.8, licht: misch(f, '#ffffff', 0.15) });
const licht = (f: string) => ({ licht: misch(f, '#ffffff', 0.2) });
const tuer = (s: Stift, p: Wand, a: number, f: string, b = 0.4, h = 0.62) => { feld(s, p, a, 0, b, h, f, { s: f, sw: 1 }); strich(s, p, [[a + b * 0.76, h * 0.45], [a + b * 0.76, h * 0.5]], W, 1.8); };
/** Gestreifte Markise vor beiden Wänden. */
function markise({ s, front: { x, y, w } }: Bau, z: number, f: string, nur?: 'l' | 'r') {
  const n = 6, b = w / n;
  for (const seite of ['r', 'l'] as const) if (!nur || nur === seite) for (const weiss of [false, true]) {
    const d = Array.from({ length: n }, (_, i) => i).filter((i) => (i % 2 === 1) === weiss).map((i) => {
      const q = (a: number, t: number, h: number) => (seite === 'l' ? s.p(x + a, y + w + t, h) : s.p(x + w + t, y + a, h));
      return `M${q(i * b, 0, z)}L${q((i + 1) * b, 0, z)}L${q((i + 1) * b, 0.36, z - 0.24)}L${q(i * b, 0.36, z - 0.24)}Z`;
    }).join('');
    s.aus.push({ d, f: weiss ? W : seite === 'l' ? f : misch(f, '#0b1a4a', 0.16) });
  }
}
/** Dreiecksgiebel auf der Dachkante, wie an einer alten Bank, nur einfacher. */
function dreieck({ s, x, y, w, h }: Bau, f: string, hoch = 0.62) {
  const p: Wand = (a, z) => s.p(x - 0.08 + a, y + w + 0.09, z), b = w + 0.16;
  s.flaeche([[x + b - 0.08, y + w + 0.09, h], [x + b / 2 - 0.08, y + w + 0.09, h + hoch], [x + b / 2 - 0.08, y + w - 0.2, h + hoch], [x + b - 0.08, y + w - 0.2, h]], misch(f, '#0b1a4a', 0.3));
  eck(s, p, [[0, h], [b, h], [b / 2, h + hoch]], W, { s: f, sw: 2.4 });
  return (r: number, g: string) => scheibe(s, p, b / 2, h + hoch * 0.36, r, g, licht(g));
}
const treppe = ({ s, x, y, w }: Bau) => { for (const [t, h] of [[0.42, 0.07], [0.27, 0.14]]) s.koerper(x + 0.42, y + w - 0.05, 0, w - 0.84, t, h, TON, 0.03); };
const kiste = (s: Stift, x: number, y: number, z: number, g: number, f = HOLZ) => s.koerper(x, y, z, g, g, g * 0.72, material(f), 0.02);
const oben = (b: Bau, i: number, j: number, z = b.z) => welt(b.s.mitte, b.x + i * b.w, b.y + j * b.w, z);
/** Uhr auf einer Wand. */
const uhr = (s: Stift, p: Wand, a: number, z: number, r: number, rand = S) => { scheibe(s, p, a, z, r, W, { s: rand, sw: 1.8, licht: '#FFF3C9' }); strich(s, p, [[a, z + r * 0.62], [a, z], [a + r * 0.45, z - r * 0.2]], S, 1.4); };
const euro = (s: Stift, p: Wand, a: number, z: number, r: number, f: string, sw = 2) => { strich(s, p, bogen(a, z, r, 50, 310, 9), f, sw, licht(f)); for (const q of [0.28, -0.28]) strich(s, p, [[a - r * 1.4, z + r * q], [a + r * 0.1, z + r * q]], f, sw * 0.7, licht(f)); };
const prozent = (s: Stift, p: Wand, a: number, z: number, r: number, f: string, sw = 1.8) => { strich(s, p, [[a - r * 0.8, z - r], [a + r * 0.8, z + r]], f, sw); scheibe(s, p, a - r * 0.65, z + r * 0.6, r * 0.36, f); scheibe(s, p, a + r * 0.65, z - r * 0.6, r * 0.36, f); };
const zettel = (s: Stift, p: Wand, a: number, z: number, b: number, h: number, zeilen: number, f = '#b7c5cf') => { feld(s, p, a, z, b, h, W, { s: '#dbe4ea', sw: 1, licht: '#FFF9E6' }); for (let i = 0; i < zeilen; i++) strich(s, p, [[a + b * 0.16, z + h * (0.84 - (i * 0.62) / zeilen)], [a + b * (i % 2 ? 0.62 : 0.84), z + h * (0.84 - (i * 0.62) / zeilen)]], f, 1.3); };
const mast = (b: Bau, i: number, j: number, h: number, f = GRAU, sw = 2) => { const [p, q] = oben(b, i, j); b.s.aus.push({ d: `M${p} ${q}V${q - h}`, s: f, sw }); return [p, q - h] as const; };
const flagge = (b: Bau, i: number, j: number, h: number, streifen: string[]) => { const [p, q] = mast(b, i, j, h, '#8a96a0', 1.6); streifen.forEach((f, k) => b.s.aus.push({ d: `M${p + 0.8} ${q + k * 3.6}h15v3.6h-15Z`, f })); };

const BESONDERS: Record<string, (b: Bau) => void> = {
  // ---------------------------------------------------------------- Taschengeld
  filiale(b) { const { s } = b; treppe(b); dreieck(b, b.c)(0.2, GELB); const p: Wand = (a, z) => s.p(b.x + a, b.y + b.w + 0.1, z); for (const a of [-0.07, 0.07]) strich(s, p, [[b.w / 2 + a, b.h + 0.2], [b.w / 2 + a, b.h + 0.28]], S, 1.7); // Groschen schaut heraus
   
    s.koerper(b.x + b.w + 0.08, b.y + 0.7, 0, 0.3, 0.42, 0.85, material(b.c), 0.05); const q: Wand = (a, z) => s.p(b.x + b.w + 0.39, b.y + 1.12 - a, z); feld(s, q, 0.08, 0.5, 0.26, 0.2, '#dfe9ff', licht('#dfe9ff')); }, // Geldautomat
  kiosk(b) { const { s, x, y, z } = b; markise(b, 0.95, b.c);
    const p: Wand = (a, h) => s.p(x + 0.12 + a, y + 0.42, z + h); // Riesige Karte auf dem Dach
    eck(s, p, [[0, 0.08], [1.5, 0.08], [1.5, 1.02], [0, 1.02]], BLAU, { s: BLAU, sw: 3, licht: '#3b78ff' }); feld(s, p, 0, 0.72, 1.5, 0.16, S); feld(s, p, 0.16, 0.38, 0.3, 0.22, GELB, licht(GELB)); strich(s, p, [[0.16, 0.22], [0.9, 0.22]], W, 1.8); scheibe(s, p, 1.24, 0.3, 0.13, ROT); },
  sparturm(b) { const { s, h } = b; const p = b.vorn, n = 5, voll = Math.max(3, b.stufe + 2); // Eine Anzeige, wie weit das Sparziel ist. Ganz ausgebaut ist sie voll.
    feld(s, p, -0.2, 0.18, 0.4, h - 0.36, W, { s: W, sw: 3, licht: '#FFF9E6' });
    for (let i = 0; i < n; i++) feld(s, p, -0.15, 0.24 + (i * (h - 0.48)) / n, 0.3, (h - 0.48) / n - 0.05, i === voll - 1 ? GELB : i < voll ? [GRUEN, '#36c97f', '#5fd596', '#7fddaa'][i] : '#dbe4ea', i < voll ? licht(GELB) : {});
    flagge(b, 0.3, 0.3, 30, [GELB, GELB, GELB]); },
  handyladen(b) { const { s, x, y, w } = b;
    s.koerper(x + 0.38, y + w + 0.02, 0, 0.86, 0.14, 1.5, DUNKEL, 0.05); const p: Wand = (a, z) => s.p(x + 0.38 + a, y + w + 0.17, z); // Handy, so groß wie das Haus
    feld(s, p, 0.07, 0.14, 0.72, 1.24, '#dfe9ff', { licht: '#cfe0ff' }); for (const [i, f] of [ROT, GRUEN, BLAU, GELB, ROSA, HIMMEL].entries()) feld(s, p, 0.13 + (i % 2) * 0.33, 0.98 - Math.floor(i / 2) * 0.33, 0.25, 0.22, f, licht(f));
    const [m, n] = mast(b, 0.5, 0.15, 26); s.kreis(m, n, 2, ROT, { licht: '#ff8f80' }); for (const r of [5, 9]) s.aus.push({ d: `M${m - r} ${n - r * 0.6}Q${m} ${n - r * 1.7} ${m + r} ${n - r * 0.6}`, s: GRAU, sw: 1.5 }); },
  markthalle(b) { const { s, x, y, w } = b; markise(b, 0.86, ROT);
    for (const [i, f] of [ROT, GELB, '#ff9a3c'].entries()) { kiste(s, x + 0.12 + i * 0.52, y + w + 0.16, 0, 0.36); for (const k of [0, 1, 2]) { const [p, q] = welt(s.mitte, x + 0.22 + i * 0.52 + (k % 2) * 0.16, y + w + 0.26 + (k > 1 ? 0.14 : 0), 0.3); s.kreis(p, q, 2.4, f); } }
    const p: Wand = (a, z) => s.p(x + 0.4 + a, y + 0.5, b.z + z); schild(s, p, 0, 0.1, 0.95, 0.56, GELB); scheibe(s, p, 0.34, 0.36, 0.17, ROT); strich(s, p, [[0.34, 0.5], [0.42, 0.62]], '#268a51', 2); scheibe(s, p, 0.66, 0.34, 0.15, GRUEN); },
  paketstation(b) { const { s, x, y, w } = b;
    for (const p of [b.l, b.r]) for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) feld(s, p, 0.14 + i * 0.3, 0.08 + k * 0.27, 0.26, 0.23, i === 2 && k === 1 ? '#dfe9ff' : (i * 3 + k) % 4 === 0 ? GELB : misch(GELB, '#ffffff', 0.35), i === 2 && k === 1 ? licht('#dfe9ff') : {});
    for (const [i, j, g, z] of [[0.5, 0.42, 0.62, 0], [0.62, 0.5, 0.42, 0.45]]) { s.koerper(x + i, y + j, b.z + z, g, g, g * 0.72, material(HOLZ), 0.02); s.flaeche([[x + i + g * 0.4, y + j, b.z + z + g * 0.73], [x + i + g * 0.6, y + j, b.z + z + g * 0.73], [x + i + g * 0.6, y + j + g, b.z + z + g * 0.73], [x + i + g * 0.4, y + j + g, b.z + z + g * 0.73]], '#f3d9b8'); }
    kiste(s, x + 0.2, y + w + 0.12, 0, 0.34); },
  // ---------------------------------------------------------------- Erstes Gehalt
  lohnbuero(b) { const { s } = b, p = b.l; feld(s, p, 0.36, 0.5, 1.06, 1.36, W, { s: '#dbe4ea', sw: 1.5, licht: '#FFF9E6' }); // Die Abrechnung hängt an der Fassade
    feld(s, p, 0.36, 1.62, 1.06, 0.24, S); for (let i = 0; i < 3; i++) { strich(s, p, [[0.48, 1.44 - i * 0.18], [0.92, 1.44 - i * 0.18]], '#b7c5cf', 1.5); strich(s, p, [[1.12, 1.44 - i * 0.18], [1.3, 1.44 - i * 0.18]], ROT, 1.5); }
    feld(s, p, 0.46, 0.6, 0.86, 0.26, GRUEN, licht(GRUEN)); strich(s, p, [[0.9, 0.73], [1.2, 0.73]], W, 1.8); tuer(s, b.r, 0.66, S, 0.46); uhr(s, b.r, 0.88, 1.32, 0.3); },
  klinik(b) { const { s, x, y, w } = b, p = b.l; schild(s, p, 0.5, 0.86, 0.76, 0.66, BLAU, W); strich(s, p, [[0.72, 1.02], [0.72, 1.36]], W, 3); strich(s, p, [[1.04, 1.02], [1.04, 1.36]], W, 3); strich(s, p, [[0.72, 1.19], [1.04, 1.19]], W, 3);
    s.koerper(x + 0.3, y + w + 0.1, 0.07, 0.9, 0.34, 0.42, TON, 0.05); const q: Wand = (a, z) => s.p(x + 0.3 + a, y + w + 0.45, z); feld(s, q, 0, 0.18, 0.9, 0.09, ROT); feld(s, q, 0.62, 0.3, 0.22, 0.15, '#8fc0ff', licht(HIMMEL)); // Rettungswagen
    for (const a of [0.2, 0.7]) scheibe(s, q, a, 0.07, 0.08, S); const [m, n] = welt(s.mitte, x + 1.05, y + w + 0.27, 0.53); s.kreis(m, n, 2.2, BLAU, { licht: '#8fc0ff' }); s.schein(m, n, 8, 8, 0.6);
    const [u, v] = mast(b, 0.24, 0.24, 17); s.kreis(u, v, 2, ROT, { licht: '#ff8f80' }); },
  finanzamt(b) { const { s, x, y, w } = b, p = b.l; schild(s, p, 0.42, 0.58, 0.9, 0.96, W, S); // Das Paragrafenzeichen
    const paragraf: Punkt[] = [[1.05, 1.31], [0.97, 1.39], [0.84, 1.39], [0.75, 1.31], [0.77, 1.22], [0.97, 1.09], [1.02, 1.0], [0.96, 0.92]];
    strich(s, p, paragraf, S, 2.4); strich(s, p, paragraf.map(([u, v]) => [1.77 - u, 2.12 - v]), S, 2.4); // Von oben und unten gleich
    for (const [i, h, f] of [[0.28, 5, GELB], [0.86, 3, ROT], [1.3, 4, GRUEN]] as const) for (let k = 0; k < h; k++) s.koerper(x + i, y + w + 0.12, k * 0.09, 0.32, 0.26, 0.075, k % 2 ? TON : material(f), 0.02); // Aktenstapel vor der Tür
    flagge(b, 0.2, 0.25, 30, ['#1b2333', '#e63c2f', GELB]); },
  vertragshaus(b) { const { s, x, y, w } = b, p = b.l; zettel(s, p, 0.34, 0.26, 0.86, 0.98, 4); strich(s, p, [[0.46, 0.42], [0.58, 0.52], [0.66, 0.38], [0.76, 0.5], [0.98, 0.42]], BLAU, 1.8);
    const [m, n] = welt(s.mitte, x + 1.28, y + w + 0.12, 0.05); // Ein Füller, so groß wie ein Baum
    s.aus.push({ d: `M${m} ${n}L${m + 0.4} ${n - 10}L${m + 6.6} ${n - 8}Z`, f: GELB }, { d: `M${m + 4} ${n - 10}L${m + 13} ${n - 36}`, s: BLAU, sw: 7 }, { d: `M${m + 13.4} ${n - 37}L${m + 16} ${n - 45}`, s: S, sw: 6 }); },
  minijob(b) { const { s, x, y, w } = b; markise(b, 0.95, b.c); if (b.stufe >= 2) for (const [i, f] of (b.stufe >= 3 ? [[0.3, ROT], [1.2, GELB]] : [[0.3, ROT]]) as [number, string][]) { const [q, r] = welt(s.mitte, x + i, y + w + 0.34); s.kreis(q, r, 5.5, '#0b5a33', { o: 0.14 }, 2.6); s.aus.push({ d: `M${q} ${r}V${r - 19}`, s: GRAU, sw: 1.6 }); s.kreis(q, r - 6, 5, W, { s: '#c6d2da', sw: 1 }, 2.2); s.aus.push({ d: `M${q - 10} ${r - 15}Q${q} ${r - 27} ${q + 10} ${r - 15}Q${q} ${r - 12} ${q - 10} ${r - 15}Z`, f }); } // Jetzt mit Tischen draußen
    const [m, n] = oben(b, 0.34, 0.34); // Kaffeetasse auf dem Dach
    s.aus.push({ d: `M${m + 11} ${n - 17}q10 -1 8 6q-2 6 -11 5`, s: W, sw: 3.4 }, { d: `M${m - 14} ${n - 21}L${m - 10} ${n - 3}Q${m} ${n + 3} ${m + 10} ${n - 3}L${m + 14} ${n - 21}Z`, f: W, licht: '#FFF6DE' }, { d: `M${m - 12.4} ${n - 14}L${m - 11} ${n - 8}Q${m} ${n - 3} ${m + 11} ${n - 8}L${m + 12.4} ${n - 14}Q${m} ${n - 9} ${m - 12.4} ${n - 14}Z`, f: b.c });
    s.kreis(m, n - 21, 14, '#e9eff2', {}, 5); s.kreis(m, n - 20.6, 11.4, '#7a4a2c', {}, 3.7); for (const q of [-5, 3]) s.aus.push({ d: `M${m + q} ${n - 27}q-4 -4 0 -8t0 -8`, s: W, sw: 2, o: 0.85 }); },
  beleghaus(b) { const { s, x, y, w, h } = b; treppe(b); const p: Wand = (a, z) => s.p(x + a, y + w + 0.1, z), a = 0.5, br = 0.76; // Ein endloser Kassenbon
    const zack: Punkt[] = Array.from({ length: 7 }, (_, i) => [a + br - (i * br) / 6, 0.42 + (i % 2 ? 0.1 : 0)]); eck(s, p, [[a, h + 0.02], [a + br, h + 0.02], ...zack], W, { s: '#c6d2da', sw: 1, licht: '#FFF9E6' });
    for (let i = 0; i < 4; i++) { strich(s, p, [[a + 0.1, h - 0.18 - i * 0.18], [a + 0.36, h - 0.18 - i * 0.18]], '#8a96a0', 1.4); strich(s, p, [[a + 0.52, h - 0.18 - i * 0.18], [a + 0.66, h - 0.18 - i * 0.18]], '#8a96a0', 1.4); } strich(s, p, [[a + 0.1, 0.66], [a + 0.66, 0.66]], GRUEN, 2.4);
    s.koerper(x + 0.36, y + w - 0.3, h, 1.04, 0.42, 0.34, material(b.c), 0.18); },
  // ---------------------------------------------------------------- Eigene Wohnung
  wohnhaus(b) { const { s, x, y, w } = b; tuer(s, b.l, 0.68, BLAU, 0.4, 0.6);
    for (const z of [0.72, 1.3]) { s.koerper(x + w, y + 0.5, z, 0.26, 0.95, 0.06, TON, 0.02); const q: Wand = (a, h) => s.p(x + w + 0.27, y + 1.45 - a, h); feld(s, q, 0, z + 0.06, 0.95, 0.2, W); for (let i = 0; i < 5; i++) { const [m, n] = q(0.1 + i * 0.19, z + 0.3).split(' ').map(Number); s.kreis(m, n, 2, i % 2 ? GELB : ROSA); s.kreis(m, n + 2, 1.6, '#268a51'); } } // Balkone mit Blumen
    schornstein(b); },
  schluesseldienst(b) { const { s, x, y, w } = b, p: Wand = (a, z) => s.p(x + a, y + w + 0.12, z); // Der Schlüssel hängt quer über der Front
    scheibe(s, p, 0.42, 0.72, 0.33, W, { s: S, sw: 2, licht: '#FFF9E6' }); scheibe(s, p, 0.42, 0.72, 0.13, misch(b.c, '#0b1a4a', 0.2)); strich(s, p, [[0.74, 0.72], [1.58, 0.72]], S, 7); strich(s, p, [[0.74, 0.72], [1.58, 0.72]], W, 4.4, { licht: '#FFF9E6' }); for (const a of [1.28, 1.5]) { strich(s, p, [[a, 0.66], [a, 0.42]], S, 5.4); strich(s, p, [[a, 0.68], [a, 0.45]], W, 3); }
    tuer(s, b.r, 0.66, BLAU); schornstein(b); },
  auskunftei(b) { const { s } = b, p = b.l, a = 0.875, z = 0.8; feld(s, p, 0.2, 0.56, 1.35, 0.94, S, { s: S, sw: 2 }); // Die Score-Anzeige
    for (const [von, bis, f] of [[180, 134, ROT], [132, 90, GELB], [88, 46, '#7fddaa'], [44, 0, GRUEN]] as const) strich(s, p, bogen(a, z, 0.46, von, bis, 5), f, 5, licht(f)); strich(s, p, [[a, z], [a + 0.24, z + 0.3]], W, 2.2); scheibe(s, p, a, z, 0.08, W); tuer(s, b.r, 0.66, S);
    const [m, n] = oben(b, 0.3, 0.3); s.aus.push({ d: `M${m + 5} ${n - 14}L${m + 11} ${n - 3}`, s: S, sw: 4 }); s.kreis(m, n - 21, 8, '#dfe9ff', { s: S, sw: 2.6, licht: '#cfe0ff' }); },
  heizwerk(b) { const { s, x, y } = b; for (const [i, j, h] of [[0.2, 0.5, 1.5], [0.62, 0.12, 1.15]]) { const z = b.z; s.koerper(x + i, y + j, z, 0.34, 0.34, h, TON, 0.169); s.koerper(x + i, y + j, z + h * 0.45, 0.35, 0.35, 0.2, material(ROT), 0.174); s.koerper(x + i, y + j, z + h - 0.12, 0.35, 0.35, 0.13, material(ROT), 0.174); }
    const p = b.vorn; scheibe(s, p, 0, 0.82, 0.34, W, { s: S, sw: 1.8, licht: '#FFF9E6' }); eck(s, p, [[0, 1.08], [0.17, 0.82], [0.12, 0.64], [0, 0.58], [-0.12, 0.64], [-0.17, 0.82]], ROT, licht('#ff9a3c')); eck(s, p, [[0, 0.88], [0.08, 0.72], [0, 0.62], [-0.08, 0.72]], GELB, licht(GELB)); },
  feuerwache(b) { const { s, x, y } = b; // Zwei Tore und ein Schlauchturm
    for (const a of [0.12, 0.96]) { feld(s, b.l, a, 0, 0.68, 0.72, W, { s: W, sw: 1 }); for (const z of [0.18, 0.36, 0.54]) strich(s, b.l, [[a, z], [a + 0.68, z]], '#c6d2da', 1); feld(s, b.l, a + 0.1, 0.4, 0.48, 0.14, '#8fc0ff', licht('#FFE08A')); }
    s.koerper(x + 0.16, y + 0.16, b.z, 0.62, 0.62, 1.15, material(b.c), 0.05); s.koerper(x + 0.1, y + 0.1, b.z + 1.15, 0.74, 0.74, 0.12, TON, 0.05); const p: Wand = (a, z) => s.p(x + 0.16 + a, y + 0.79, b.z + z); feld(s, p, 0.2, 0.6, 0.22, 0.36, W, licht('#FFE08A'));
    const [m, n] = welt(s.mitte, x + 0.47, y + 0.47, b.z + 1.3); s.kreis(m, n - 2, 3.2, BLAU, { licht: '#8fc0ff' }); s.schein(m, n - 2, 13, 13, 0.7); },
  'wg-haus'(b) { const { s, x, y, w, h } = b; // Jedes Zimmer hat seine eigene Farbe
    for (const [i, f] of [GELB, HIMMEL, '#7fddaa'].entries()) feld(s, b.l, 0.1 + i * 0.53, h * 0.52, 0.48, h * 0.4, f, licht(f)); for (const [i, f] of [BLAU, '#ff9a3c'].entries()) feld(s, b.r, 0.12 + i * 0.8, h * 0.52, 0.7, h * 0.4, f, licht(f));
    for (const [n, z] of [[0, h + 0.16], [1, h + 0.96]]) if (b.stufe >= n + 2) { for (let i = 0; i < 3; i++) { const f = [ROT, '#7fddaa', GELB, HIMMEL][(i + n) % 4]; feld(s, b.l, 0.1 + i * 0.53, z, 0.48, 0.46, f, licht(f)); } for (let i = 0; i < 2; i++) { const f = [GRUEN, GELB, BLAU][(i + n) % 3]; feld(s, b.r, 0.12 + i * 0.8, z, 0.7, 0.46, f, licht(f)); } }
    for (let i = 0; i < 3; i++) strich(s, b.l, [[0.34 + i * 0.53, h * 0.6], [0.34 + i * 0.53, h * 0.78]], W, 3, licht(W)); tuer(s, b.l, 0.68, S, 0.38, h * 0.44);
    const p: Wand = (a, z) => s.p(x + a, y + w + 0.3, z); for (const a of [0.2, 0.52]) strich(s, p, bogen(a, 0.15, 0.13), S, 1.5); strich(s, p, [[0.2, 0.15], [0.34, 0.34], [0.46, 0.34], [0.36, 0.15], [0.2, 0.15]], ROT, 1.6);
    const [m, n] = mast(b, 0.5, 0.2, 18); s.aus.push({ d: `M${m - 6} ${n - 3}L${m + 5} ${n + 4}`, s: GRAU, sw: 1.6 }); s.kreis(m - 2, n, 5, W, { s: '#c6d2da', sw: 1.4 }, 4); },
  // ---------------------------------------------------------------- Bank von innen
  zentrale(b) { const { s, x, y, w } = b; treppe(b); dreieck(b, b.c, 0.7); prozent(s, (a, z) => s.p(x + a, y + w + 0.1, z), w / 2, b.h + 0.25, 0.15, b.c, 1.8);
    for (const j of [0.1, w - 0.42]) { s.koerper(x + w - 0.42, y + j, b.h, 0.36, 0.36, 0.26, TON, 0.179); const [m, n] = welt(s.mitte, x + w - 0.24, y + j + 0.18, b.h + 0.26); s.kreis(m, n - 2, 5, GELB, licht(GELB), 5.6); } },
  zinsturm(b) { const { s } = b, p = b.l; // Balken, die immer schneller wachsen
    feld(s, p, 0.16, 0.14, 1.43, 1.46, S, { s: S, sw: 2 }); [0.16, 0.24, 0.38, 0.62, 1.0].forEach((h, i) => feld(s, p, 0.28 + i * 0.25, 0.26, 0.19, h, [GRUEN, '#36c97f', '#7fddaa', '#ffe07a', GELB][i], licht(GELB))); strich(s, p, [[0.3, 0.62], [0.72, 0.8], [1.02, 1.1], [1.26, 1.46]], W, 1.6);
    const [m, n] = mast(b, 0.35, 0.35, 24, W, 3); s.aus.push({ d: `M${m - 7} ${n + 5}L${m} ${n - 5}L${m + 7} ${n + 5}Z`, f: GELB, s: GELB, sw: 2, ...licht(GELB) }); },
  kreditbuero(b) { const { s } = b, p = b.l; schild(s, p, 0.26, 0.5, 1.22, 1.24, W, S); feld(s, p, 0.26, 1.48, 1.22, 0.26, ROT); for (const a of [0.52, 1.22]) strich(s, p, [[a, 1.66], [a, 1.84]], S, 2.4); // Der Ratenkalender
    for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { const da = k * 4 + i < 7; feld(s, p, 0.36 + i * 0.27, 1.18 - k * 0.28, 0.2, 0.2, da ? GRUEN : '#dbe4ea', da ? licht(GRUEN) : {}); } tuer(s, b.r, 0.66, S); },
  supermarkt(b) { const { s, x, y, w } = b; markise(b, 0.86, GRUEN); const p: Wand = (a, z) => s.p(x + 0.2 + a, y + 0.45, b.z + z); // Preisschild mit Pfeil nach oben
    eck(s, p, [[0, 0.5], [0.3, 0.92], [1.36, 0.92], [1.36, 0.08], [0.3, 0.08]], GELB, { s: S, sw: 1.8, licht: '#FFE27A' }); scheibe(s, p, 0.26, 0.5, 0.08, S); strich(s, p, [[0.94, 0.24], [0.94, 0.74]], S, 3); strich(s, p, [[0.74, 0.55], [0.94, 0.76], [1.14, 0.55]], S, 3);
    const q: Wand = (a, z) => s.p(x + 0.25 + a, y + w + 0.42, z); strich(s, q, [[0, 0.5], [0.1, 0.46], [0.2, 0.18], [0.56, 0.18]], GRAU, 1.6); eck(s, q, [[0.13, 0.44], [0.66, 0.44], [0.58, 0.24], [0.2, 0.24]], '#dbe4ea', { s: GRAU, sw: 1.3 }); for (const a of [0.26, 0.52]) scheibe(s, q, a, 0.08, 0.05, S); },
  kaufhaus(b) { const { s } = b, p = b.l; feld(s, p, 0.14, 0.08, 1.47, 0.6, S, { s: S, sw: 1.4 }); for (const [i, f] of [ROT, GELB, HIMMEL].entries()) { feld(s, p, 0.2 + i * 0.47, 0.13, 0.42, 0.5, misch(f, '#ffffff', 0.5), licht(f)); eck(s, p, [[0.3 + i * 0.47, 0.13], [0.52 + i * 0.47, 0.13], [0.46 + i * 0.47, 0.46], [0.36 + i * 0.47, 0.46]], f); } // Schaufenster
    markise(b, 0.92, b.c, 'l'); uhr(s, b.l, 0.875, 1.18, 0.2, ROT);
    const [m, n] = oben(b, 0.32, 0.32); s.aus.push({ d: `M${m - 5} ${n - 21}Q${m - 5} ${n - 31} ${m} ${n - 31}T${m + 5} ${n - 21}`, s: S, sw: 2 }, { d: `M${m - 11} ${n - 22}H${m + 11}L${m + 13} ${n}H${m - 13}Z`, f: b.c, s: S, sw: 1.8, ...licht(b.c) }); uhr2(s, m, n - 11, 6); },
  rentenhaus(b) { const { s, x, y, w } = b; const [m, n] = oben(b, 0.36, 0.36); // Eine Sanduhr auf dem Dach, davor eine Bank unter dem Baum
    s.aus.push({ d: `M${m - 9} ${n - 30}H${m + 9}Q${m + 9} ${n - 21} ${m + 1.6} ${n - 16}Q${m + 9} ${n - 11} ${m + 9} ${n - 2}H${m - 9}Q${m - 9} ${n - 11} ${m - 1.6} ${n - 16}Q${m - 9} ${n - 21} ${m - 9} ${n - 30}Z`, f: '#dfe9ff', s: W, sw: 1.6, licht: '#cfe0ff' }, { d: `M${m - 7.5} ${n - 25}H${m + 7.5}Q${m + 6} ${n - 20} ${m} ${n - 16.4}Q${m - 6} ${n - 20} ${m - 7.5} ${n - 25}ZM${m - 8} ${n - 3}Q${m} ${n - 12} ${m + 8} ${n - 3}Z`, f: GELB, ...licht(GELB) }, { d: `M${m - 11} ${n - 31}H${m + 11}M${m - 11} ${n - 1}H${m + 11}`, s: HOLZ, sw: 3.4 });
    const p = b.vorn; tuer(s, (a, z) => p(a - 0.18, z), 0, BLAU, 0.36, 0.56); for (const i of [0.12, 0.52]) s.koerper(x + i, y + w + 0.12, 0, 0.08, 0.16, 0.14, DUNKEL, 0.02); s.koerper(x + 0.05, y + w + 0.1, 0.14, 0.62, 0.2, 0.07, material(HOLZ), 0.02); s.baum(x + w + 0.12, y + 0.55, 0.8, ROSA); },
  // ---------------------------------------------------------------- Börse
  boersensaal(b) { const { s, x, y, w } = b; treppe(b); const p: Wand = (a, z) => s.p(x - 0.08 + a, y + w + 0.1, z), q: Wand = (a, z) => s.p(x + w + 0.1, y + w + 0.08 - a, z), br = w + 0.16; // Das Kursband läuft um die Ecke
    for (const f of [p, q]) feld(s, f, 0, b.h - 0.1, br, 0.62, S); strich(s, p, [[0.12, b.h + 0.08], [0.42, b.h + 0.26], [0.7, b.h + 0.12], [1.05, b.h + 0.34], [1.35, b.h + 0.22], [1.8, b.h + 0.42]], '#4be08d', 2.4, licht('#4be08d')); strich(s, q, [[0.1, b.h + 0.42], [0.5, b.h + 0.24], [0.8, b.h + 0.34], [1.2, b.h + 0.06], [1.75, b.h + 0.28]], '#ff7a6a', 2.4, licht('#ff7a6a')); },
  korbhalle(b) { const { s, h } = b, p = b.vorn; // Ein Korb voller Firmen
    for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const a = -0.98 + i * 0.22; feld(s, p, a, 0.1 + k * ((h - 0.2) / 4), 0.2, (h - 0.2) / 4 - 0.05, (i + k) % 2 ? misch(b.c, '#8a4b12', 0.42) : misch(b.c, '#ffffff', 0.4)); }
    const [m, n] = oben(b, 0.5, 0.5); s.aus.push({ d: `M${m - 25} ${n}C${m - 24} ${n - 44} ${m + 24} ${n - 44} ${m + 25} ${n}`, s: misch(b.c, '#8a4b12', 0.45), sw: 4 }); for (const [i, j, f] of [[-14, -4, ROT], [13, -5, BLAU], [-5, -10, GRUEN], [6, -11, ROSA], [0, -2, W]] as const) if (b.stufe < 3 || i * i > 100) s.kreis(m + i, n + j, 6, f, licht(f)); },
  wetterwarte(b) { const { s } = b, p = b.l; schild(s, p, 0.3, 0.62, 1.15, 0.88, HIMMEL, W); scheibe(s, p, 0.7, 1.12, 0.22, GELB, licht(GELB)); eck(s, p, [[0.62, 0.8], [1.26, 0.8], [1.32, 0.94], [1.22, 1.06], [1.08, 1.08], [0.98, 1.2], [0.8, 1.14], [0.74, 1.0], [0.6, 0.94]], W, { licht: '#eef4ff' });
    const [m, n] = mast(b, 0.35, 0.35, 32, GRAU, 2.2); s.aus.push({ d: `M${m - 11} ${n}H${m + 10}M${m + 5} ${n - 4}L${m + 11} ${n}L${m + 5} ${n + 4}`, s: ROT, sw: 2.6 }, { d: `M${m - 7} ${n + 9}H${m + 7}`, s: GRAU, sw: 1.6 }); s.kreis(m - 8, n + 9, 2.4, W); s.kreis(m + 8, n + 9, 2.4, W); tuer(s, b.r, 0.66, S); },
  anleihehaus(b) { const { s } = b, p = b.l; feld(s, p, 0.26, 0.62, 1.24, 1.42, '#fff6dd', { s: '#d9b872', sw: 2.4, licht: '#FFF3C9' }); for (let i = 0; i < 4; i++) strich(s, p, [[0.44, 1.8 - i * 0.18], [i % 2 ? 1.12 : 1.32, 1.8 - i * 0.18]], '#c9a45c', 1.6); // Eine Urkunde mit Siegel
    eck(s, p, [[1.02, 0.96], [1.12, 0.5], [1.2, 0.6], [1.3, 0.52], [1.32, 0.96]], ROT); scheibe(s, p, 1.18, 0.98, 0.21, ROT, { s: W, sw: 1.4, ...licht(ROT) }); scheibe(s, p, 1.18, 0.98, 0.09, W); tuer(s, b.r, 0.66, S); flagge(b, 0.25, 0.25, 32, ['#1b2333', '#e63c2f', GELB]); },
  leuchtturm(b) { const { s, x, y, w, h } = b, n = 6 + 2 * Math.max(0, b.stufe - 1); for (let i = 0; i < n; i++) s.koerper(x, y, (i * h) / n, w, w, h / n, i % 2 ? TON : material(b.c), w / 2 - 0.001); // Ringel
    const m = b.z; s.koerper(x + 0.36, y + 0.36, m, 0.78, 0.78, 0.5, ['#ffffff', '#ffe9a8', '#ffd45e'], 0.389); s.koerper(x + 0.26, y + 0.26, m + 0.5, 0.98, 0.98, 0.14, material(ROT), 0.489);
    const [p, q] = welt(s.mitte, x + w / 2, y + w / 2, m + 0.28); s.schein(p, q, 30, 24); s.aus.push({ d: `M${p} ${q}L${p + 74} ${q - 17}L${p + 74} ${q + 13}ZM${p} ${q}L${p - 74} ${q - 13}L${p - 74} ${q + 17}Z`, f: '#FFF3C9', o: 0.26, nurNachts: true }); tuer(s, (a, z) => b.vorn(a - 0.18, z), 0, BLAU, 0.36, 0.34); },
  rechenzentrum(b) { const { s, x, y } = b; for (const p of [b.l, b.r]) { feld(s, p, 0.12, 0.08, 1.5, 0.78, S); for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { feld(s, p, 0.18 + i * 0.36, 0.14 + k * 0.23, 0.31, 0.17, '#3a424d'); strich(s, p, [[0.23 + i * 0.36, 0.22 + k * 0.23], [0.25 + i * 0.36, 0.22 + k * 0.23]], (i + k) % 3 ? '#4be08d' : GELB, 2.4, licht('#4be08d')); } } // Serverschränke mit Lämpchen
    const w = [0.2, 0.72]; for (const i of w) { s.koerper(x + i, y + 0.16, b.z, 0.44, 0.44, 0.3, TON, 0.219); const [m, n] = welt(s.mitte, x + i + 0.22, y + 0.38, b.z + 0.3); s.kreis(m, n, 6, S, {}, 3); s.aus.push({ d: `M${m - 5} ${n}h10M${m - 2} ${n - 2.4}l4 4.8`, s: '#c6d2da', sw: 1.2 }); } // Lüfter
    const [m, n] = mast(b, 0.16, 0.7, 20); for (const r of [4, 8]) s.aus.push({ d: `M${m - r} ${n - r * 0.5}Q${m} ${n - r * 1.6} ${m + r} ${n - r * 0.5}`, s: BLAU, sw: 1.6 }); },
  // ---------------------------------------------------------------- Wirtschaft
  grossmarkt(b) { const { s, x, y, w } = b; markise(b, 0.94, BLAU); const [m, n] = oben(b, 0.34, 0.34); // Die Waage: Angebot und Nachfrage
    s.aus.push({ d: `M${m} ${n}V${n - 32}M${m - 7} ${n}H${m + 7}M${m - 17} ${n - 25}L${m + 17} ${n - 33}`, s: S, sw: 2.6 }, { d: `M${m - 17} ${n - 25}L${m - 23} ${n - 13}H${m - 11}ZM${m + 17} ${n - 33}L${m + 11} ${n - 21}H${m + 23}Z`, s: S, sw: 1.2 }, { d: `M${m - 24} ${n - 13}H${m - 10}Q${m - 11} ${n - 7} ${m - 17} ${n - 7}T${m - 24} ${n - 13}Z`, f: ROT, ...licht(ROT) }, { d: `M${m + 10} ${n - 21}H${m + 24}Q${m + 23} ${n - 15} ${m + 17} ${n - 15}T${m + 10} ${n - 21}Z`, f: GELB, ...licht(GELB) });
    kiste(s, x + 0.1, y + w + 0.12, 0, 0.36); kiste(s, x + 0.5, y + w + 0.14, 0, 0.36); kiste(s, x + 0.3, y + w + 0.13, 0.26, 0.34, '#c98f5c'); },
  messehalle(b) { const { s, x, y, w, h } = b; // Ein Schiff im Tor und ein Kran darüber
    feld(s, b.l, 0.22, 0, 1.3, h * 0.82, S); const p: Wand = (a, z) => s.p(x + a, y + w + 0.26, z); eck(s, p, [[0.3, 0.52], [1.5, 0.6], [1.26, 0.06], [0.46, 0.06]], ROT, { s: ROT, sw: 1 }); eck(s, p, [[0.36, 0.36], [1.42, 0.42], [1.5, 0.6], [0.3, 0.52]], W); eck(s, p, [[0.62, 0.55], [1.12, 0.58], [1.12, 0.86], [0.62, 0.86]], W, { s: '#c6d2da', sw: 1, licht: '#FFF9E6' }); strich(s, p, [[0.72, 0.72], [1.02, 0.72]], BLAU, 2.4);
    const [m, n] = welt(s.mitte, x + 0.1, y + 0.3, b.z - 0.5); s.aus.push({ d: `M${m} ${n + 14}V${n - 40}M${m - 12} ${n - 36}H${m + 36}M${m} ${n - 46}L${m + 34} ${n - 36}M${m} ${n - 46}L${m - 11} ${n - 36}M${m} ${n - 46}V${n - 38}`, s: '#e6a700', sw: 2.6 }, { d: `M${m + 29} ${n - 35}V${n - 22}`, s: S, sw: 1.2 }); s.aus.push({ d: `M${m + 25} ${n - 22}h8v6h-8Z`, f: HOLZ }); s.kreis(m, n - 47, 1.8, ROT, { licht: '#ff8f80' }); },
  zentralbank(b) { const { s, x, y, w } = b, p = b.l; feld(s, p, 0.16, 0.5, 1.43, 1.3, '#0a3fc0', { s: W, sw: 1.8, licht: '#2f6bff' }); // Zwölf Sterne und der Euro
    for (const [a, z] of bogen(0.875, 1.15, 0.48, 0, 330, 11)) scheibe(s, p, a, z, 0.055, GELB, licht(GELB)); euro(s, p, 0.93, 1.15, 0.27, GELB, 2.4); s.koerper(x + 0.45, y + w, 0, 0.85, 0.3, 0.34, TON, 0.04); tuer(s, b.r, 0.66, S); for (const i of [0.18, 0.5]) mast(b, i, 0.2, i < 0.3 ? 26 : 18, W, 2); },
  kontorhaus(b) { const { s } = b, p = b.l; schild(s, p, 0.2, 0.52, 1.35, 1.36, W, S); // Zwei Seiten, eine Summe
    strich(s, p, [[0.2, 1.6], [1.55, 1.6]], S, 2); strich(s, p, [[0.875, 0.52], [0.875, 1.88]], S, 2); [[0.3, 0.72, 0.4, BLAU], [0.3, 1.14, 0.34, HIMMEL], [0.98, 0.72, 0.5, ROT], [0.98, 1.24, 0.24, GELB]].forEach(([a, z, h, f]) => feld(s, p, a as number, z as number, 0.46, h as number, f as string, licht(f as string))); strich(s, p, [[0.3, 0.62], [0.76, 0.62]], S, 1.8); strich(s, p, [[0.98, 0.62], [1.44, 0.62]], S, 1.8); tuer(s, b.r, 0.66, S); },
  gruenderhaus(b) { const { s, x, y, w } = b; const [m, n] = welt(s.mitte, x + 0.42, y + w + 0.2, 0); // Die Rakete steht bereit, im Giebel brennt eine Idee
    s.kreis(m, n, 9, '#0b5a33', { o: 0.14 }, 4); s.aus.push({ d: `M${m - 6} ${n - 12}L${m - 11} ${n - 1}L${m - 4} ${n - 5}ZM${m + 6} ${n - 12}L${m + 11} ${n - 1}L${m + 4} ${n - 5}Z`, f: ROT }, { d: `M${m} ${n - 41}Q${m + 9} ${n - 29} ${m + 6} ${n - 4}H${m - 6}Q${m - 9} ${n - 29} ${m} ${n - 41}Z`, f: W, s: '#c6d2da', sw: 1, licht: '#eef4ff' }, { d: `M${m} ${n - 41}Q${m + 5} ${n - 34} ${m + 6.6} ${n - 28}H${m - 6.6}Q${m - 5} ${n - 34} ${m} ${n - 41}Z`, f: ROT }); s.kreis(m, n - 20, 3.4, HIMMEL, { s: S, sw: 1.5, ...licht(HIMMEL) }); s.aus.push({ d: `M${m - 3.6} ${n - 3}L${m} ${n + 5}L${m + 3.6} ${n - 3}Z`, f: '#ff9a3c', ...licht(GELB) });
    const z = b.z - 0.85 + 0.3; scheibe(s, b.l, w / 2, z, 0.2, W, { s: S, sw: 1.4, licht: '#FFE08A' }); strich(s, b.l, [[w / 2 - 0.08, z - 0.27], [w / 2 + 0.08, z - 0.27]], S, 2.4); schornstein(b); },
  rathaus(b) { const { s, x, y } = b; treppe(b); const z = b.z; // Uhrturm
    s.koerper(x + 0.24, y + 0.24, z, 0.72, 0.72, 1.2, TON, 0.06); const p: Wand = (a, h) => s.p(x + 0.24 + a, y + 0.97, z + h), q: Wand = (a, h) => s.p(x + 0.97, y + 0.96 - a, z + h); uhr(s, p, 0.36, 0.78, 0.24, b.c); uhr(s, q, 0.36, 0.78, 0.24, b.c); s.koerper(x + 0.16, y + 0.16, z + 1.2, 0.88, 0.88, 0.1, material(b.c), 0.05);
    const [m, n] = welt(s.mitte, x + 0.6, y + 0.6, z + 1.3); s.aus.push({ d: `M${m - 12} ${n}L${m} ${n - 19}L${m + 12} ${n}Q${m} ${n + 9} ${m - 12} ${n}Z`, f: b.c }, { d: `M${m} ${n + 5}L${m} ${n - 19}L${m + 12} ${n}Q${m + 6} ${n + 4.4} ${m} ${n + 5}Z`, f: misch(b.c, '#0b1a4a', 0.2) }); s.kreis(m, n - 20, 2.2, GELB, licht(GELB)); },
};
/** Schornstein auf der rechten Dachfläche. */
function schornstein(b: Bau) { b.s.koerper(b.x + 1.24, b.y + 0.3, b.z - 0.62, 0.26, 0.26, 0.62, material('#c4705a'), 0.03); }
/** Uhr, die frei steht und nicht an einer Wand. */
function uhr2(s: Stift, a: number, b: number, r: number) { s.kreis(a, b, r, W, { licht: '#FFF3C9' }); s.aus.push({ d: `M${a} ${b - r * 0.6}V${b}H${a + r * 0.5}`, s: S, sw: 1.4 }); }

/** Noch nicht gebaut: dieselbe Form, aber blass wie ein Modell aus Papier. */
const HELL = (c: string) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)); return (r * 0.3 + g * 0.59 + b * 0.11) / 255; };
const blass = (c?: string) => (c?.startsWith('#') ? misch('#a9b8c4', '#ffffff', 0.12 + 0.88 * HELL(c)) : c);

/** front: Maße des Hauses in seiner Stufe, d: so viel breiter ist es geworden. z: Höhe, auf der das Dach liegt. */
export function zeichneBesonderes(m: Punkt, g: Gebaeude, { d, h: hoch, ...front }: { x: number; y: number; w: number; d: number; h: number }, z: number, stufe: number, akzent: string): Flaeche[] {
  const f = BESONDERS[g.id];
  if (!f) return [];
  // Säulenhäuser zeichnen über die ganze Breite. Bei allen anderen bleibt der Schmuck gleich groß und rückt mit der Wand nach vorn.
  const breit = g.form === 'saeulen', x = front.x + (breit ? 0 : 2 * d), y = front.y + (breit ? 0 : 2 * d), w = front.w - (breit ? 0 : 2 * d);
  const s = new Stift(m), r = w / 2;
  const vorn: Wand = (a, h) => { const t = ((45 - a * 52) * Math.PI) / 180; return s.p(x + r + r * Math.cos(t), y + r + r * Math.sin(t), h); };
  f({ s, x, y, w, front, h: hoch, z, c: akzent, stufe, l: (a, h) => s.p(x + a, y + w, h), r: (a, h) => s.p(x + w, y + w - a, h), vorn });
  return stufe > 0 ? s.aus : s.aus.filter((q) => !q.nurNachts).map((q) => ({ ...q, licht: undefined, f: blass(q.f), s: blass(q.s) }));
}
/** Für den Test: Jedes Gebäude soll eigene Merkmale haben. */
export const hatBesonderes = (id: string) => id in BESONDERS;
