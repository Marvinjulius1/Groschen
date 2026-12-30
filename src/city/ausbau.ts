/**
 * Farbwelten der Viertel und alles, was ein Gebäude mit seiner Stufe dazubekommt.
 * Stufe 1 ist schlicht. Stufe 2 bringt Leben: Pflanzen, Banner, Vorplatz. Stufe 3 ist der große Auftritt: Glas, Gold, Dachterrasse, Licht.
 * Neues Gebäude? Unter seiner Kennung in AUSBAU eintragen, was dazukommt. Ohne Eintrag bekommt es SONST.
 */
import type { Gebaeude } from '@/content/typen';
import { E, material, misch, Stift, TON, welt, type Flaeche, type Material } from './stift';

export interface Stil { wand: string; dach: string; akzent: string; glas: string }
/** Je Viertel zwei bis drei Wandtöne, eine Dachfarbe und ein Akzent. So gehört ein Viertel zusammen und bleibt vom nächsten zu unterscheiden. */
const WELTEN: Record<string, { wand: string[]; dach: string; akzent: string; glas: string }> = {
  taschengeld: { wand: ['#fff1cf', '#ffffff', '#ffdf8f'], dach: '#ffb400', akzent: '#0a55f5', glas: '#6f9fe0' }, // Sonnig
  gehalt: { wand: ['#ffffff', '#d6e5fb', '#eef4fb'], dach: '#0a55f5', akzent: '#ffb400', glas: '#5b8fdc' }, // Büros in Blau und Weiß
  wohnung: { wand: ['#f8e4cf', '#e07a62', '#fff3e4'], dach: '#b8412f', akzent: '#12a05c', glas: '#7c9cc0' }, // Ziegel und Sand
  bank: { wand: ['#f7f5ee', '#e3ebe2', '#fffdf6'], dach: '#0b7a4b', akzent: '#e5a916', glas: '#5f9a8a' }, // Marmor, Dunkelgrün, Gold
  boerse: { wand: ['#3c4f6d', '#2c3b55', '#506786'], dach: '#1c273a', akzent: '#19cf7a', glas: '#8ecbff' }, // Glas und Neon
  wirtschaft: { wand: ['#f3e7d2', '#e8d6ba', '#fbf3e4'], dach: '#2f9d8c', akzent: '#ff5c49', glas: '#7893ad' }, // Sandstein und Kupferdächer
};
/** Hier gibt das Gebäude selbst die Farbe vor. */
const EIGEN: Record<string, Partial<Stil>> = {
  korbhalle: { akzent: '#ffc800' }, leuchtturm: { akzent: '#ff5c49' }, feuerwache: { wand: '#e5523f', dach: '#8f2f24', akzent: '#ff5c49' }, klinik: { wand: '#ffffff' }, minijob: { akzent: '#12a05c' }, heizwerk: { wand: '#cf6a54' },
};
export function stilVon(viertel: string, g: Gebaeude): Stil {
  const f = WELTEN[viertel] ?? WELTEN.taschengeld;
  return { wand: f.wand[(g.platz[0] + 2 * g.platz[1]) % f.wand.length], dach: f.dach, akzent: f.akzent, glas: f.glas, ...EIGEN[g.id] };
}

/** x, y, w: das ganze Haus. dx, dy, dw: die Dachfläche. z: Oberkante. kante: Unterkante des Daches am First- oder Flachdach. */
export interface Haus { s: Stift; g: Gebaeude; x: number; y: number; w: number; dx: number; dy: number; dw: number; h: number; z: number; stil: Stil; stufe: number; dachFrei: boolean }
const GOLD: Material = ['#ffe08a', '#f2b91d', '#c98f0c'], HOLZ: Material = ['#d9a873', '#b9814e', '#99683c'], BLATT = ['#1a9a57', '#23b56a', '#6bd49a'], STAHL: Material = ['#6d7a88', '#4a5664', '#36404c'];
const glasmat = (st: Stil): Material => [misch(st.glas, '#ffffff', 0.62), misch(st.glas, '#ffffff', 0.32), misch(st.glas, '#0b1a4a', 0.12)];
const ball = (s: Stift, x: number, y: number, z: number, r: number, bunt?: string) => { const [a, b] = welt(s.mitte, x, y, z); s.kreis(a, b - r * 0.7, r, BLATT[0]); s.kreis(a - r * 0.18, b - r * 0.95, r * 0.72, BLATT[1]); if (bunt) for (const [i, j] of [[-0.4, -0.5], [0.45, -0.9], [0.1, -0.2]]) s.kreis(a + i * r, b + j * r, r * 0.24, bunt); };
const linie = (s: Stift, p: [number, number, number][], f: string, sw: number, extra: Partial<Flaeche> = {}) => s.aus.push({ d: `M${p.map((q) => s.p(...q)).join('L')}`, s: f, sw, ...extra });
const boden = (s: Stift, x: number, y: number, w: number, d: number, z: number, f: string, r = 0.1, extra: Partial<Flaeche> = {}) => s.flaeche(s.umriss(x, y, w, d, r, 3).map((q) => [...q, z] as [number, number, number]), f, extra);

type Teil = (q: Haus) => void;
/** Rückt einen Punkt auf der Dachfläche in die Welt: 0 bis 1 in beide Richtungen. */
const auf = (q: Haus, i: number, j: number) => [q.dx + i * q.dw, q.dy + j * q.dw] as const;

// ------------------------------------------------------------------ Dach, hinter dem Merkmal des Hauses
const HINTEN = {
  garten(q) { const { s } = q; boden(s, q.dx + 0.1, q.dy + 0.1, q.dw - 0.2, q.dw - 0.2, q.z + 0.01, '#5cc98a', 0.22); for (const [i, j, r] of [[0.16, 0.55, 3.6], [0.16, 0.84, 3], [0.55, 0.14, 3.6], [0.85, 0.16, 3]]) { const [x, y] = auf(q, i, j); ball(s, x, y, q.z, r, i > 0.5 ? '#ffffff' : '#ff9ec4'); } },
  deck(q) { const { s } = q; boden(s, q.dx + 0.1, q.dy + 0.1, q.dw - 0.2, q.dw - 0.2, q.z + 0.01, HOLZ[0], 0.22); for (let i = 1; i < 6; i++) linie(s, [[q.dx + 0.16, q.dy + (i * q.dw) / 6, q.z + 0.012], [q.dx + q.dw - 0.16, q.dy + (i * q.dw) / 6, q.z + 0.012]], HOLZ[1], 0.7); },
  solar(q) { for (const j of [0.14, 0.42]) { const [x, y] = auf(q, 0.52, j), a = q.dw * 0.4, t = q.dw * 0.2; q.s.flaeche([[x, y, q.z + 0.26], [x + a, y, q.z + 0.26], [x + a, y + t, q.z + 0.06], [x, y + t, q.z + 0.06]], '#16397f', { s: '#c9d6e6', sw: 1 }); for (const e of [0.33, 0.67]) linie(q.s, [[x + a * e, y, q.z + 0.26], [x + a * e, y + t, q.z + 0.06]], '#7fa4e8', 0.7); } },
  klima(q) { for (const [i, j] of [[0.6, 0.12], [0.6, 0.4]]) { const [x, y] = auf(q, i, j); q.s.koerper(x, y, q.z, q.dw * 0.22, q.dw * 0.2, 0.2, TON, 0.03); const [a, b] = welt(q.s.mitte, x + q.dw * 0.11, y + q.dw * 0.1, q.z + 0.2); q.s.kreis(a, b, 2.6, '#5a6472', {}, 1.4); } },
} satisfies Record<string, Teil>;

// ------------------------------------------------------------------ Dach, vor dem Merkmal
const VORN_DACH = {
  pool(q) { const { s } = q, [x, y] = auf(q, 0.52, 0.56), b = q.dw * 0.4, t = q.dw * 0.34; boden(s, x - 0.05, y - 0.05, b + 0.1, t + 0.1, q.z + 0.03, '#ffffff', 0.1); boden(s, x, y, b, t, q.z + 0.035, '#2fc4e8', 0.08, { licht: '#7fe9ff' }); linie(s, [[x + b * 0.2, y + t * 0.35, q.z + 0.04], [x + b * 0.55, y + t * 0.35, q.z + 0.04]], '#c9f5ff', 1.1); linie(s, [[x + b * 0.45, y + t * 0.7, q.z + 0.04], [x + b * 0.8, y + t * 0.7, q.z + 0.04]], '#c9f5ff', 1.1); const [m, n] = welt(s.mitte, x + b / 2, y + t / 2, q.z); s.schein(m, n, 16, 10, 0.5); },
  schirme(q) { for (const [i, j, f] of [[0.84, 0.5, q.stil.akzent], [0.52, 0.84, '#ffffff']] as const) { const [x, y] = auf(q, i, j), [a, b] = welt(q.s.mitte, x, y, q.z); q.s.koerper(x - 0.17, y - 0.09, q.z, 0.34, 0.18, 0.07, TON, 0.04); q.s.aus.push({ d: `M${a} ${b}V${b - 11}`, s: '#8a6a4f', sw: 1.3 }, { d: `M${a - 7} ${b - 8.6}Q${a} ${b - 17.5} ${a + 7} ${b - 8.6}Q${a} ${b - 6.4} ${a - 7} ${b - 8.6}Z`, f }); } },
  heli(q) { const [x, y] = auf(q, 0.68, 0.68), [a, b] = welt(q.s.mitte, x, y, q.z + 0.02), r = q.dw * 7.4; q.s.kreis(a, b, r, '#3a424d', {}, r / 2); q.s.kreis(a, b, r * 0.82, 'none', { s: '#ffe08a', sw: 1.2, licht: '#ffe08a' }, r * 0.41); q.s.aus.push({ d: `M${a - 3.2} ${b - 0.4}L${a + 0.6} ${b + 2}M${a - 0.4} ${b - 1.9}L${a + 3.4} ${b + 0.5}M${a - 1.3} ${b + 0.8}L${a + 1.5} ${b - 0.7}`, s: '#ffffff', sw: 1.4, licht: '#ffffff' }); },
  /** Lichterkette auf Pfosten, rund um die Dachkante. */
  lichter(q) { const { s } = q, e = 0.06, w = q.dw - 2 * e, x = q.dx + e, y = q.dy + e, p = [[x + w, y], [x + w, y + w], [x, y + w]].map(([a, b]) => welt(s.mitte, a, b, q.z)), h = 9;
    s.aus.push({ d: p.map(([a, b]) => `M${a} ${b}V${b - h}`).join(''), s: '#4a5664', sw: 1.2 });
    for (let i = 0; i < 2; i++) { const [[a, b], [c, d]] = [p[i], p[i + 1]]; s.aus.push({ d: `M${a} ${b - h}Q${(a + c) / 2} ${(b + d) / 2 - h + 7} ${c} ${d - h}`, s: '#4a5664', sw: 0.7 }); for (const t of [0.2, 0.4, 0.6, 0.8]) { const u = a + (c - a) * t, v = b + (d - b) * t - h + 14 * t * (1 - t) + 1; s.kreis(u, v, 1.4, '#ffd45e', { licht: '#fff0b8' }); if (t === 0.4) s.schein(u, v, 9, 8, 0.7); } } },
} satisfies Record<string, Teil>;

// ------------------------------------------------------------------ Fassade und Vorplatz, rechte Seite
/** Punkt auf der rechten Wand: a von vorn nach hinten. */
const rechts = (q: Haus, a: number, z: number, vor = 0.02): [number, number, number] => [q.x + q.w + vor, q.y + q.w - a, z];
const wand = (q: Haus, a: number, z: number, b: number, h: number, f: string, extra: Partial<Flaeche> = {}) => q.s.flaeche([rechts(q, a, z), rechts(q, a + b, z), rechts(q, a + b, z + h), rechts(q, a, z + h)], f, extra);
const SEITE = {
  banner(q) { const o = Math.max(1.3, q.g.form === 'giebel' ? q.z - 0.1 : q.z - 0.2), u = Math.max(0.55, o - 1.15), m = 0.29; q.s.flaeche([rechts(q, 0.12, o), rechts(q, 0.46, o), rechts(q, 0.46, u), rechts(q, m, u + 0.13), rechts(q, 0.12, u)], q.stil.akzent, { licht: misch(q.stil.akzent, '#ffffff', 0.18) }); linie(q.s, [rechts(q, 0.08, o), rechts(q, 0.5, o)], '#f2b91d', 2); const [a, b] = q.s.p(...rechts(q, m, o - 0.36)).split(' ').map(Number); q.s.kreis(a, b, 2.5, '#ffd640', { s: '#ffffff', sw: 0.8, licht: '#ffe27a' }, 3); },
  /** Gläserner Aufzug an der Außenwand. Die Kabine leuchtet nachts. */
  aufzug(q) { const h = (q.g.form === 'giebel' ? q.z : q.z + 0.12), y = q.y + 0.16, x = q.x + q.w; q.s.koerper(x - 0.02, y, 0, 0.27, 0.42, h, ['#ffffff', '#cfe6fb', '#a7cdf0'], 0.04); for (let z = 0.6; z < h - 0.1; z += 0.6) linie(q.s, [[x - 0.02, y + 0.42, z], [x + 0.25, y + 0.42, z], [x + 0.25, y, z]], '#ffffff', 1); q.s.koerper(x + 0.04, y + 0.06, h * 0.52, 0.22, 0.34, 0.36, ['#ffe9a8', '#ffd45e', '#f2b91d'], 0.03); q.s.aus[q.s.aus.length - 2].licht = '#ffe9a8'; const [a, b] = welt(q.s.mitte, x + 0.2, y + 0.2, h * 0.52 + 0.2); q.s.schein(a, b, 12, 12, 0.8); q.s.koerper(x - 0.05, y - 0.03, h, 0.33, 0.48, 0.08, GOLD, 0.03); },
  efeu(q) { for (const [a, z, r] of [[0.18, 0.2, 4.2], [0.34, 0.45, 4], [0.16, 0.72, 4], [0.3, 1.02, 3.4], [0.18, 1.3, 2.8]]) if (z < q.z - 0.2) { const [u, v] = q.s.p(...rechts(q, a, z)).split(' ').map(Number); q.s.kreis(u, v, r, BLATT[0], {}, r * 1.15); q.s.kreis(u - 1, v - 1.2, r * 0.55, BLATT[2]); } },
  balkone(q) { for (let z = q.g.hoehe + 0.14; z < q.z - 0.3; z += 0.73) { const y = q.y + q.w - 1.12; q.s.koerper(q.x + q.w, y, z, 0.24, 0.72, 0.06, TON, 0.02); q.s.flaeche([[q.x + q.w + 0.24, y, z + 0.06], [q.x + q.w + 0.24, y + 0.72, z + 0.06], [q.x + q.w + 0.24, y + 0.72, z + 0.26], [q.x + q.w + 0.24, y, z + 0.26]], '#cfe6fb', { o: 0.85, s: '#ffffff', sw: 1 }); for (const i of [0.14, 0.36, 0.58]) ball(q.s, q.x + q.w + 0.16, y + i, z + 0.24, 1.9, '#ff9ec4'); } },
  /** Senkrechtes Lichtband an der vorderen Ecke. */
  neon(q) { const o = q.z - 0.08; for (const a of [0.1, 0.22]) linie(q.s, [rechts(q, a, 0.15), rechts(q, a, o)], q.stil.akzent, 1.8, { licht: misch(q.stil.akzent, '#ffffff', 0.35) }); const [u, v] = q.s.p(...rechts(q, 0.16, o * 0.6)).split(' ').map(Number); q.s.schein(u, v, 11, 26, 0.5); },
  bildschirm(q) { const z = Math.max(0.85, q.z - 1.12); wand(q, 0.14, z, 0.88, 0.62, '#0e1626', { s: '#6d7a88', sw: 1.3 }); linie(q.s, [[0.22, 0.14], [0.4, 0.3], [0.56, 0.2], [0.76, 0.44], [0.92, 0.5]].map(([a, h]) => rechts(q, a, z + h, 0.03)), '#4be08d', 1.8, { licht: '#7dffb4' }); const [u, v] = q.s.p(...rechts(q, 0.58, z + 0.3)).split(' ').map(Number); q.s.schein(u, v, 16, 16, 0.5); },
} satisfies Record<string, Teil>;
/** Was vor der rechten Wand steht. Platz ist dort nur für eine schmale Reihe. */
const BODEN = {
  kuebel(q) { for (const a of [0.3, 1.24]) { const y = q.y + q.w - a, x = q.x + q.w + 0.2; q.s.koerper(x - 0.1, y - 0.1, 0, 0.2, 0.2, 0.18, material(q.stil.akzent), 0.03); ball(q.s, x, y, 0.2, 4.2); } },
  hecke(q) { q.s.koerper(q.x + q.w + 0.1, q.y + 0.2, 0, 0.2, q.w - 0.5, 0.24, ['#6bd49a', '#23b56a', '#1a9a57'], 0.09); for (const i of [0.3, 0.55, 0.8]) { const [a, b] = welt(q.s.mitte, q.x + q.w + 0.2, q.y + i * q.w, 0.26); q.s.kreis(a, b, 1.6, '#ffffff'); } },
  /** Goldene Pfosten mit Kordel und Teppich zur Tür. */
  teppich(q) { const { s } = q, x = q.x + q.w, y = q.y + q.w - 1.08; boden(s, x, y, 0.42, 0.46, 0.012, '#d9362b', 0.02); for (const a of [y - 0.04, y + 0.5]) { for (const i of [0.1, 0.4]) { const [u, v] = welt(s.mitte, x + i, a); s.aus.push({ d: `M${u} ${v}V${v - 6}`, s: '#e5a916', sw: 1.6 }); s.kreis(u, v - 6.6, 1.4, '#ffe08a'); } const [u, v] = welt(s.mitte, x + 0.1, a), [m, n] = welt(s.mitte, x + 0.4, a); s.aus.push({ d: `M${u} ${v - 5.4}Q${(u + m) / 2} ${(v + n) / 2 - 1.6} ${m} ${n - 5.4}`, s: '#b8241b', sw: 1.2 }); } },
  auto(q) { const { s } = q, x = q.x + q.w + 0.1, y = q.y + 0.24; s.koerper(x, y, 0.06, 0.32, 0.8, 0.16, material(q.stil.akzent), 0.08); s.koerper(x + 0.03, y + 0.2, 0.22, 0.26, 0.42, 0.13, ['#ffffff', '#8ecbff', '#5b8fdc'], 0.06); for (const i of [0.16, 0.62]) { const [a, b] = welt(s.mitte, x + 0.33, y + i, 0.07); s.kreis(a, b, 1.7, '#1b2333', {}, 2); } },
  tische(q) { for (const [i, f] of [[0.32, q.stil.akzent], [0.92, '#ffffff']] as const) { const [a, b] = welt(q.s.mitte, q.x + q.w + 0.24, q.y + i * q.w * 0.9); q.s.kreis(a, b, 4.4, '#0b5a33', { o: 0.14 }, 2); q.s.aus.push({ d: `M${a} ${b}V${b - 15}`, s: '#5a6472', sw: 1.4 }); q.s.kreis(a, b - 5, 3.8, '#ffffff', { s: '#c6d2da', sw: 0.8 }, 1.7); q.s.aus.push({ d: `M${a - 8} ${b - 12}Q${a} ${b - 22} ${a + 8} ${b - 12}Q${a} ${b - 9.4} ${a - 8} ${b - 12}Z`, f }); } },
  lampen(q) { for (const a of [0.24, 1.4]) { const [u, v] = welt(q.s.mitte, q.x + q.w + 0.2, q.y + q.w - a); q.s.schein(u, v, 14, 7, 0.8); q.s.aus.push({ d: `M${u} ${v}V${v - 12}`, s: '#4a5664', sw: 1.4 }); q.s.kreis(u, v - 13, 2.3, '#ffffff', { s: '#4a5664', sw: 0.8, licht: '#ffe9a8' }); q.s.schein(u, v - 13, 9, 9, 0.8); } },
  raeder(q) { for (const i of [0.3, 0.52, 0.74]) { const x = q.x + q.w + 0.18, y = q.y + i * q.w, [a, b] = welt(q.s.mitte, x, y); q.s.kreis(a - 2.6, b - 2.4, 2.3, 'none', { s: '#1b2333', sw: 1 }); q.s.kreis(a + 2.8, b - 4.6, 2.3, 'none', { s: '#1b2333', sw: 1 }); q.s.aus.push({ d: `M${a - 2.6} ${b - 2.4}L${a - 0.6} ${b - 7}L${a + 2.2} ${b - 8.6}L${a + 2.8} ${b - 4.6}`, s: q.stil.akzent, sw: 1.4 }); } },
} satisfies Record<string, Teil>;

type Dach = keyof typeof HINTEN | keyof typeof VORN_DACH; type Vorn = keyof typeof SEITE | keyof typeof BODEN;
interface Plan { zwei: { dach?: Dach[]; vorn: Vorn[] }; drei: { dach?: Dach[]; vorn: Vorn[] } }
const SONST: Plan = { zwei: { dach: ['garten'], vorn: ['kuebel'] }, drei: { dach: ['deck', 'schirme', 'lichter'], vorn: ['banner', 'aufzug', 'kuebel'] } };
/** drei ersetzt zwei: Was auf Stufe 2 schon da ist und bleiben soll, steht in beiden. */
export const AUSBAU: Record<string, Plan> = {
  filiale: { zwei: { vorn: ['hecke'] }, drei: { vorn: ['hecke', 'banner', 'lampen'] } },
  kiosk: { zwei: { dach: ['garten'], vorn: ['raeder'] }, drei: { dach: ['deck', 'schirme', 'lichter'], vorn: ['tische'] } },
  sparturm: { zwei: { dach: ['garten'], vorn: ['hecke'] }, drei: { dach: ['deck', 'pool', 'lichter'], vorn: ['hecke', 'lampen'] } },
  handyladen: { zwei: { vorn: ['kuebel'] }, drei: { vorn: ['neon', 'aufzug', 'kuebel'] } },
  markthalle: { zwei: { dach: ['garten'], vorn: ['raeder'] }, drei: { dach: ['garten', 'lichter'], vorn: ['tische'] } },
  paketstation: { zwei: { dach: ['klima'], vorn: ['hecke'] }, drei: { dach: ['heli', 'lichter'], vorn: ['auto'] } },
  lohnbuero: { zwei: { dach: ['garten'], vorn: ['kuebel'] }, drei: { dach: ['deck', 'pool', 'lichter'], vorn: ['banner', 'aufzug', 'teppich'] } },
  klinik: { zwei: { dach: ['garten'], vorn: ['hecke'] }, drei: { dach: ['heli'], vorn: ['aufzug', 'neon', 'kuebel'] } },
  finanzamt: { zwei: { dach: ['solar'], vorn: ['raeder'] }, drei: { dach: ['garten', 'solar', 'lichter'], vorn: ['banner', 'aufzug', 'auto'] } },
  vertragshaus: { zwei: { vorn: ['hecke'] }, drei: { vorn: ['banner', 'aufzug', 'lampen'] } },
  minijob: { zwei: { dach: ['garten'], vorn: ['tische'] }, drei: { dach: ['deck', 'schirme', 'lichter'], vorn: ['tische'] } },
  beleghaus: { zwei: { vorn: ['kuebel'] }, drei: { vorn: ['kuebel', 'banner'] } },
  wohnhaus: { zwei: { vorn: ['hecke'] }, drei: { vorn: ['balkone', 'hecke'] } },
  schluesseldienst: { zwei: { vorn: ['raeder'] }, drei: { vorn: ['efeu', 'balkone', 'lampen'] } },
  auskunftei: { zwei: { dach: ['klima'], vorn: ['kuebel'] }, drei: { dach: ['lichter'], vorn: ['neon', 'aufzug', 'kuebel'] } },
  heizwerk: { zwei: { vorn: ['hecke'] }, drei: { dach: ['lichter'], vorn: ['kuebel', 'lampen'] } },
  feuerwache: { zwei: { dach: ['klima'], vorn: ['hecke'] }, drei: { dach: ['heli', 'lichter'], vorn: ['lampen'] } },
  'wg-haus': { zwei: { vorn: ['efeu', 'raeder'] }, drei: { vorn: ['efeu', 'tische'] } },
  zentrale: { zwei: { vorn: ['kuebel'] }, drei: { vorn: ['banner', 'kuebel', 'lampen'] } },
  zinsturm: { zwei: { dach: ['garten'], vorn: ['hecke'] }, drei: { dach: ['lichter'], vorn: ['neon', 'aufzug', 'auto'] } },
  kreditbuero: { zwei: { dach: ['garten'], vorn: ['kuebel'] }, drei: { dach: ['deck', 'pool', 'schirme'], vorn: ['banner', 'aufzug', 'teppich'] } },
  supermarkt: { zwei: { dach: ['solar'], vorn: ['raeder'] }, drei: { dach: ['garten', 'solar', 'lichter'], vorn: ['auto'] } },
  kaufhaus: { zwei: { dach: ['garten'], vorn: ['kuebel'] }, drei: { dach: ['deck', 'schirme', 'lichter'], vorn: ['banner', 'aufzug', 'teppich'] } },
  rentenhaus: { zwei: { dach: ['garten'], vorn: ['lampen'] }, drei: { dach: ['deck', 'pool', 'lichter'], vorn: ['lampen'] } },
  boersensaal: { zwei: { vorn: ['lampen'] }, drei: { vorn: ['lampen', 'neon'] } },
  korbhalle: { zwei: { vorn: [] }, drei: { vorn: [] } },
  wetterwarte: { zwei: { dach: ['solar'], vorn: ['kuebel'] }, drei: { dach: ['lichter'], vorn: ['bildschirm', 'aufzug', 'kuebel'] } },
  anleihehaus: { zwei: { dach: ['klima'], vorn: ['kuebel'] }, drei: { dach: ['deck', 'pool', 'lichter'], vorn: ['neon', 'aufzug', 'teppich'] } },
  leuchtturm: { zwei: { vorn: ['hecke'] }, drei: { vorn: ['hecke', 'lampen'] } },
  rechenzentrum: { zwei: { dach: ['klima'], vorn: ['hecke'] }, drei: { dach: ['solar', 'heli', 'lichter'], vorn: ['bildschirm', 'auto'] } },
  grossmarkt: { zwei: { dach: ['garten'], vorn: ['raeder'] }, drei: { dach: ['garten', 'schirme', 'lichter'], vorn: ['tische'] } },
  messehalle: { zwei: { vorn: ['hecke'] }, drei: { vorn: ['banner', 'aufzug', 'auto'] } },
  zentralbank: { zwei: { dach: ['garten'], vorn: ['kuebel'] }, drei: { dach: ['lichter'], vorn: ['banner', 'aufzug', 'teppich'] } },
  kontorhaus: { zwei: { dach: ['solar'], vorn: ['hecke'] }, drei: { dach: ['garten', 'pool', 'lichter'], vorn: ['banner', 'aufzug', 'hecke'] } },
  gruenderhaus: { zwei: { vorn: ['raeder'] }, drei: { vorn: ['neon', 'aufzug', 'tische'] } },
  rathaus: { zwei: { vorn: ['kuebel'] }, drei: { vorn: ['kuebel', 'banner', 'lampen'] } },
};
/** Auf einem Dach mit gekaufter Deko bleibt nur die Lichterkette. */
const dachPlan = (q: Haus) => (plan(q).dach ?? []).filter((t) => !q.dachFrei || t === 'lichter');
const plan = (q: Haus): Plan['drei'] => { const p = AUSBAU[q.g.id] ?? SONST; return q.stufe >= 3 ? p.drei : q.stufe === 2 ? p.zwei : { vorn: [] }; };

/** Gepflasterter Sockel. Ab Stufe 3 mit goldener Kante und Licht im Boden. */
export function sockel(q: Haus) {
  if (q.stufe < 2) return;
  const e = q.stufe >= 3 ? 0.2 : 0.14, r = q.g.form === 'rund' ? q.w / 2 + e - 0.01 : 0.3;
  boden(q.s, q.x - e, q.y - e, q.w + 2 * e, q.w + 2 * e, 0, q.stufe >= 3 ? '#fbf0d9' : '#eef1ee', r, { s: q.stufe >= 3 ? '#e5a916' : '#d5dde0', sw: q.stufe >= 3 ? 1.5 : 1, licht: q.stufe >= 3 ? '#8a7440' : undefined });
}
export function dachHinten(q: Haus) { for (const t of dachPlan(q)) if (t in HINTEN) HINTEN[t as keyof typeof HINTEN](q); }
export function dachVorn(q: Haus) { for (const t of dachPlan(q)) if (t in VORN_DACH) VORN_DACH[t as keyof typeof VORN_DACH](q); }
export function vorDemHaus(q: Haus) { const v = plan(q).vorn; for (const t of v) if (t in SEITE) SEITE[t as keyof typeof SEITE](q); for (const t of v) if (t in BODEN) BODEN[t as keyof typeof BODEN](q); }

/** Farbige Dachplatte mit heller Kante. Auf Stufe 3 ist die Kante aus Gold. */
export const KAPPE = 0.12;
export function kappe(q: Haus, r: number) {
  const { s, dx: x, dy: y, dw: w, z } = q;
  s.koerper(x - 0.05, y - 0.05, z - KAPPE, w + 0.1, w + 0.1, KAPPE, q.stufe >= 3 ? GOLD : material(q.stil.dach), r);
  boden(s, x + 0.05, y + 0.05, w - 0.1, w - 0.1, z + 0.002, misch(q.stil.dach, '#ffffff', 0.18), Math.max(0.04, r - 0.08));
}
/** Das oberste Stockwerk auf Stufe 3: rundum Glas, nachts hell. */
export function glasetage(q: Haus, x: number, y: number, w: number, z: number, h: number, r: number) {
  const { s } = q, rund = q.g.form === 'rund', m = glasmat(q.stil);
  s.koerper(x - 0.05, y - 0.05, z, w + 0.1, w + 0.1, 0.1, GOLD, rund ? r + 0.05 : r);
  const von = s.aus.length;
  s.koerper(x, y, z + 0.1, w, w, h - 0.1, m, r);
  for (const f of s.aus.slice(von)) { const c = f.f === m[1] || f.f === m[2]; f.licht = c && f.f === m[2] ? '#ffcf6b' : '#ffe08a'; }
  if (rund) { for (const g of [8, 28, 48, 68, 88]) { const t = (g * Math.PI) / 180, a = x + r + r * Math.cos(t), b = y + r + r * Math.sin(t); linie(s, [[a, b, z + 0.12], [a, b, z + h]], '#ffffff', 1); } return; }
  const n = Math.max(2, Math.round((w - 0.4) / 0.36)); // Sprossen als ein Pfad je Seite
  const l = [], rr = []; for (let i = 0; i <= n; i++) { const a = 0.2 + (i * (w - 0.4)) / n; l.push(`M${s.p(x + a, y + w, z + 0.1)}L${s.p(x + a, y + w, z + h)}`); rr.push(`M${s.p(x + w, y + a, z + 0.1)}L${s.p(x + w, y + a, z + h)}`); }
  s.aus.push({ d: l.join('') + rr.join(''), s: '#ffffff', sw: 1 });
}
/** Kuppel mit goldener Laterne für Säulenhäuser. Der Tambour darunter hat Fenster. */
export function kuppel(q: Haus, z: number, glas: boolean) {
  const { s } = q, r = q.w * 0.31, mx = q.x + q.w / 2, my = q.y + q.w / 2, m = glas ? glasmat(q.stil) : material(q.stil.dach);
  s.koerper(mx - r, my - r, z, 2 * r, 2 * r, 0.34, TON, r - 0.001);
  for (const g of [5, 25, 45, 65, 85]) { const t = (g * Math.PI) / 180; linie(s, [[mx + r * Math.cos(t), my + r * Math.sin(t), z + 0.1], [mx + r * Math.cos(t), my + r * Math.sin(t), z + 0.24]], q.stil.glas, 2.6, { licht: '#ffe08a' }); }
  s.koerper(mx - r - 0.05, my - r - 0.05, z + 0.34, 2 * r + 0.1, 2 * r + 0.1, 0.07, GOLD, r + 0.049);
  const [a, b] = welt(s.mitte, mx, my, z + 0.41), b1 = r * E * 1.38, hoch = b1 * 1.02, bogen = (k: number) => `M${a - b1 * k} ${b}C${a - b1 * k} ${b - hoch * 0.75} ${a - b1 * 0.45 * k} ${b - hoch} ${a} ${b - hoch}`;
  const l = { licht: glas ? '#ffe08a' : misch(q.stil.dach, '#ffffff', 0.12) }; // Nachts angestrahlt
  s.aus.push({ d: `${bogen(1)}C${a + b1 * 0.45} ${b - hoch} ${a + b1} ${b - hoch * 0.75} ${a + b1} ${b}A${b1} ${b1 / 2} 0 0 1 ${a - b1} ${b}Z`, f: m[1], ...l }, { d: `M${a} ${b - hoch}C${a + b1 * 0.45} ${b - hoch} ${a + b1} ${b - hoch * 0.75} ${a + b1} ${b}A${b1} ${b1 / 2} 0 0 1 ${a + b1 * 0.35} ${b + b1 * 0.468}C${a + b1 * 0.4} ${b - hoch * 0.4} ${a + b1 * 0.2} ${b - hoch * 0.8} ${a} ${b - hoch}Z`, f: m[2], licht: glas ? '#ffcf6b' : misch(q.stil.dach, '#0b1a4a', 0.22) });
  s.aus.push({ d: `${bogen(0.62)}M${a} ${b - hoch}C${a + b1 * 0.28} ${b - hoch} ${a + b1 * 0.62} ${b - hoch * 0.7} ${a + b1 * 0.62} ${b + b1 * 0.36}`, s: m[0], sw: 1.1 });
  s.aus.push({ d: `M${a} ${b - hoch + 1}V${b - hoch - 8}`, s: '#e5a916', sw: 2 }); s.kreis(a, b - hoch - 2, 3, '#ffc800', { licht: '#ffe27a' }, 2.4); s.schein(a, b - hoch - 3, 14, 13, 0.8);
}
/** Auf der rechten Dachfläche von Giebelhäusern: erst Dachfenster, dann Solarzellen. */
export function dachflaeche(q: Haus, giebel: number) {
  if (q.stufe < 2) return;
  const { s, x, y, w, z } = q, p = (t: number, v: number): [number, number, number] => [x + w + 0.12 - v * (w / 2 + 0.12), y + t * w, z - 0.05 + v * (giebel + 0.05) + 0.02];
  const feld = (t: number, v: number, b: number, h: number, f: string, extra: Partial<Flaeche>) => s.flaeche([p(t, v), p(t + b, v), p(t + b, v + h), p(t, v + h)], f, extra);
  if (q.stufe === 2) { for (const t of [0.42, 0.7]) feld(t, 0.3, 0.17, 0.32, '#bfe0ff', { s: '#ffffff', sw: 1.4, licht: '#ffe08a' }); return; }
  for (const t of [0.38, 0.58, 0.78]) for (const v of [0.18, 0.46]) feld(t, v, 0.17, 0.24, '#16397f', { s: '#9db9e8', sw: 0.9 });
  linie(s, [[x + w / 2, y - 0.12, z + giebel], [x + w / 2, y + w + 0.12, z + giebel]], '#f2b91d', 2.6);
}
/** Ganz ausgebaut: eine kleine goldene Münze auf der Dachspitze, hinten, damit sie nichts verdeckt. */
export function dachmuenze(s: Stift, x: number, y: number, z: number) {
  const [a, b] = welt(s.mitte, x, y, z), v = b - 9;
  s.schein(a, v, 11, 11, 0.7); s.aus.push({ d: `M${a} ${b}V${v + 3}`, s: STAHL[1], sw: 1.4 });
  s.kreis(a + 0.8, v, 3.4, '#d98e00', { licht: '#e8a21a' }); s.kreis(a, v, 3.4, '#ffc800', { licht: '#ffe27a' });
}

const NAME: Record<Dach | Vorn, string> = {
  garten: 'ein Dachgarten', deck: 'eine Dachterrasse', solar: 'Solarzellen', klima: 'neue Technik auf dem Dach', pool: 'ein Pool', schirme: 'Sonnenschirme', heli: 'ein Landeplatz', lichter: 'eine Lichterkette',
  banner: 'ein Banner', aufzug: 'ein gläserner Aufzug', efeu: 'Efeu', balkone: 'Balkone', neon: 'Leuchtstreifen', bildschirm: 'eine Leuchttafel', kuebel: 'Pflanzkübel', hecke: 'eine Hecke', teppich: 'ein roter Teppich', auto: 'ein Auto vor der Tür', tische: 'Tische draußen', lampen: 'Wegleuchten', raeder: 'Fahrräder',
};
/** Das Auffälligste zuerst, damit im Blatt nicht die Hecke vor dem Pool steht. */
const ZUERST: (Dach | Vorn)[] = ['pool', 'heli', 'aufzug', 'bildschirm', 'teppich', 'garten', 'deck', 'balkone', 'neon', 'tische', 'auto', 'solar', 'efeu', 'banner', 'lichter', 'raeder', 'hecke', 'lampen', 'schirme', 'kuebel', 'klima'];
/** Was ein Gebäude auf dieser Stufe neu bekommt, in Worten: höchstens drei Dinge. */
export function kommtDazu(g: Gebaeude, stufe: 2 | 3): string {
  const p = AUSBAU[g.id] ?? SONST, alt = stufe === 3 ? [...(p.zwei.dach ?? []), ...p.zwei.vorn] : [], q = stufe === 3 ? p.drei : p.zwei;
  const bau = g.id === 'wg-haus' ? (stufe === 2 ? 'mehr Höhe' : 'noch mehr bunte Zimmer') : stufe === 2 ? (g.form === 'saeulen' ? 'höhere Säulen' : 'mehr Höhe') : g.form === 'saeulen' && g.id !== 'rathaus' ? 'eine Kuppel' : ['korbhalle', 'leuchtturm'].includes(g.id) ? 'ein goldener Vorplatz' : 'eine Etage aus Glas';
  const l = [bau, ...ZUERST.filter((t) => [...(q.dach ?? []), ...q.vorn].includes(t) && !alt.includes(t)).slice(0, 2).map((t) => NAME[t])];
  return l.length > 1 ? `${l.slice(0, -1).join(', ')} und ${l[l.length - 1]}` : l[0];
}
