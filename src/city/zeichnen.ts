/** Zeichnet die Stadt als Vektorflächen: Gebäude, Straßen, Deko, Autos und Bahnhof. Der Stift dazu steht in stift.ts. */
import type { Deko, Farbname, Gebaeude } from '@/content/typen';
import { VIERTEL } from '@/content';
import { dachflaeche, dachHinten, dachVorn, glasetage, kappe, kuppel, sockel, stilVon, vorDemHaus, type Haus } from './ausbau';
import { zeichneBesonderes } from './besonders';
import { mitLicht, WAHRZEICHEN, wahrzeichenHinten, wahrzeichenVorn } from './wahrzeichen';
import { ABSTAND, E, ECKE, FELD, GRUND, istRechts, MARKT, material, misch, mitte, RASTER, reihenmitte, reiheVon, Stift, TON, weit, WEIT, welt, type Flaeche, type Material, type Punkt } from './stift';
export * from './bahnhof';
export { ABSTAND, beleuchtet, E, HIMMEL, imMondlicht, istRechts, MARKT, misch, mitte, RAND, reihenmitte, reiheVon, weit, WEIT, WELT, welt, type Flaeche } from './stift';

const reihe = (von: number, bis: number, schritt: number) => { const o: number[] = []; for (let v = von; v <= bis + 1e-6; v += schritt) o.push(v); return o; };

function fensterreihen(s: Stift, x: number, y: number, w: number, von: number, bis: number, licht: string, schattenlicht: string, an: boolean) {
  const z = reihe(von + 0.38, bis - 0.45, 0.62);
  s.fenster('l', y + w, reihe(x + 0.34, x + w - 0.5, 0.52), z, 0.24, 0.28, licht, an);
  s.fenster('r', x + w, reihe(y + 0.34, y + w - 0.5, 0.52), z, 0.24, 0.28, schattenlicht, an);
}
/** Fenster, die der Rundung folgen. */
function rundfenster(s: Stift, x: number, y: number, w: number, hoehen: number[], licht: string) {
  for (const z of hoehen) for (const [i, q] of [0.12, 0.36, 0.62, 0.86].entries()) if ((i + Math.round(z * 3)) % 4) {
    const wo = (q * 90 * Math.PI) / 180, [a, b] = welt(s.mitte, x + w / 2 + (w / 2) * Math.cos(wo), y + w / 2 + (w / 2) * Math.sin(wo), z);
    s.aus.push({ d: `M${a.toFixed(1)} ${b.toFixed(1)}V${(b - 4.6).toFixed(1)}`, s: licht, sw: 3, licht: '#FFE08A' });
  }
}
/** Zeichnet den Grundbau und gibt die Höhe zurück, auf der das nächste Stockwerk aufsetzt. */
function haus(s: Stift, x: number, y: number, w: number, h: number, form: Gebaeude['form'], mat: Material, licht: string, schattenlicht: string, an: boolean): number {
  if (form === 'rund') {
    s.koerper(x, y, 0, w, w, h, mat, w / 2 - 0.001);
    if (an) rundfenster(s, x, y, w, reihe(0.45, h - 0.35, 0.62), licht);
    return h;
  }
  if (form === 'saeulen') { // Sockel, Säulen vor dunkler Wand, Dachplatte
    s.koerper(x - 0.1, y - 0.1, 0, w + 0.2, w + 0.2, 0.2, TON, 0.2);
    s.koerper(x + 0.22, y + 0.22, 0.2, w - 0.44, w - 0.44, h - 0.5, [mat[0], mat[2], mat[2]], 0.2);
    if (an) { s.fenster('l', y + w - 0.21, [x + 0.42], [0.26], w - 0.84, h - 0.72, mat[2], true); s.fenster('r', x + w - 0.21, [y + 0.42], [0.26], w - 0.84, h - 0.72, mat[2], true); }
    const stellen = [0, 1, 2, 3].map((i) => 0.04 + (i * (w - 0.37)) / 3);
    for (const q of stellen.slice(0, 3)) s.koerper(x + w - 0.29, y + q, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
    for (const q of stellen) s.koerper(x + q, y + w - 0.29, 0.2, 0.25, 0.25, h - 0.5, TON, 0.124);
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

const eckeVon = (g: Gebaeude): Punkt => [ECKE + g.platz[0] * RASTER, ECKE + g.platz[1] * RASTER];
const breiteVon = (g: Gebaeude) => (g.form === 'rund' ? 1.5 : 1.75);

/** Wie viel jedes neue Stockwerk hoch ist: erst nach der Wiederholung, dann nach der Profi-Aufgabe. */
const STOCK = [0.8, 0.66];
/** Diese Bauten wachsen aus einem Guss, ohne Absatz zwischen den Stockwerken. */
const GLATT = ['korbhalle', 'leuchtturm'];
/**
 * So wächst ein Gebäude mit seiner Stufe, je nach Bauform auf seine Art:
 * Läden und Säulenhäuser werden auch breiter, Türme oben schmaler, bei Giebelhäusern schieben sich die Stockwerke unter das Dach.
 * d: so viel breiter an jeder Seite. h: Höhe der Fassade. z: Höhe, auf der das Dach liegt. ein: so weit ist das oberste Stockwerk eingerückt.
 */
export function wuchs(g: Gebaeude, stufe: number): { d: number; h: number; z: number; ein: number } {
  const n = Math.max(0, stufe - 1), mehr = STOCK.slice(0, n).reduce((a, b) => a + b, 0), d = ['laden', 'saeulen'].includes(g.form) ? [0, 0.1, 0.14][n] : 0;
  if (g.form === 'saeulen') { const h = g.hoehe + [0, 0.6, 0.75][n]; return { d, h, z: h + (n > 1 ? 0.8 : 0), ein: n > 1 ? 0.26 : 0 }; }
  if (g.form === 'rund') return { d, h: g.hoehe + mehr, z: g.hoehe + mehr, ein: 0 };
  return { d, h: g.hoehe, z: g.hoehe + mehr + (g.form === 'laden' && stufe > 0 ? 0.18 : 0), ein: g.form === 'stufen' ? (n > 1 ? 0.36 : 0.24) : 0 };
}
/** Ein neues Stockwerk in der Farbe des Hauses, mit hellem Absatz darunter. */
function stockwerk(s: Stift, x: number, y: number, w: number, z: number, h: number, form: Gebaeude['form'], mat: Material, licht: string, schattenlicht: string) {
  const r = form === 'rund' ? w / 2 - 0.001 : form === 'giebel' ? 0.06 : form === 'haus' || form === 'laden' ? 0.35 : 0.3;
  s.koerper(x - 0.05, y - 0.05, z, w + 0.1, w + 0.1, 0.1, TON, form === 'rund' ? r + 0.05 : r);
  s.koerper(x, y, z + 0.1, w, w, h - 0.1, mat, r);
  const f = z + 0.1 + (h - 0.4) / 2;
  if (form === 'rund') return rundfenster(s, x, y, w, [f], licht);
  s.fenster('l', y + w, reihe(x + 0.32, x + w - 0.48, 0.5), [f], 0.26, 0.3, licht, true); s.fenster('r', x + w, reihe(y + 0.32, y + w - 0.48, 0.5), [f], 0.26, 0.3, schattenlicht, true);
}

/** dachFrei: Auf dem Dach liegt gekaufte Deko, dann bleibt die eigene Dachterrasse weg. */
export function zeichneGebaeude(viertel: number, g: Gebaeude, stufe: number, dachFrei = false, mitSchwebenden = true, leuchtet = false): Flaeche[] {
  return baue(viertel, g, stufe, dachFrei, mitSchwebenden, leuchtet).s.aus;
}
/** Nur der Teil des Wahrzeichens, der über dem Haus schwebt. Die Karte bewegt ihn. */
export function zeichneSchwebendes(viertel: number, g: Gebaeude, leuchtet = false): Flaeche[] {
  const q = baue(viertel, g, 3, false, false, leuchtet), s = new Stift(q.s.mitte);
  mitLicht({ ...q, s }, WAHRZEICHEN[g.id]?.schwebt);
  return s.aus;
}
/** Jedes Viertel leuchtet in seiner Farbe. */
const LICHT: Record<string, string> = { taschengeld: '#ffb800', gehalt: '#3d8bff', wohnung: '#ff7a5c', bank: '#2fd38a', boerse: '#25e0ff', wirtschaft: '#ffc933' };
function baue(viertel: number, g: Gebaeude, stufe: number, dachFrei: boolean, mitSchwebenden: boolean, leuchtet: boolean): Haus {
  const s = new Stift(mitte(viertel)), { d, h, z, ein } = wuchs(g, stufe), an = stufe > 0, glatt = GLATT.includes(g.id), st = stilVon(VIERTEL[viertel].id, g);
  const [ex, ey] = eckeVon(g), x = ex - d, y = ey - d, w = breiteVon(g) + 2 * d, r = g.form === 'rund' ? w / 2 - 0.001 : g.form === 'giebel' ? 0.06 : g.form === 'stufen' ? 0.3 : 0.35;
  const mat = an ? material(st.wand) : (TON.map((t) => misch(t, st.dach, 0.08)) as Material);
  const hell = an ? st.glas : misch('#d5dfe6', st.dach, 0.08), dunkel = an ? misch(st.glas, '#0b1a4a', 0.14) : misch('#b7c5cf', st.dach, 0.08);
  const oben = g.form === 'stufen' ? (stufe > 1 ? ein : 0.24) : 0, q: Haus = { s, g, x, y, w, dx: x + oben, dy: y + oben, dw: w - 2 * oben, h, z, stil: st, stufe, dachFrei, licht: leuchtet ? LICHT[VIERTEL[viertel].id] ?? '#ffd84a' : undefined };
  s.schatten(x, y, w, w, z, g.form === 'rund' ? w / 2 - 0.001 : 0.35);
  sockel(q);
  /** Die neuen Stockwerke ab der Höhe von. Das letzte ist aus Glas. */
  const auf = (von: number) => STOCK.slice(0, Math.max(0, stufe - 1)).forEach((hoch, n) => {
    const i = g.form === 'stufen' ? [0.24, 0.36][n] : 0;
    if (n === 1) glasetage(q, x + i, y + i, w - 2 * i, von, hoch, r); else stockwerk(s, x + i, y + i, w - 2 * i, von, hoch, g.form, mat, hell, dunkel);
    von += hoch;
  });
  const besonderes = (dach: number) => { wahrzeichenHinten(q); s.aus.push(...zeichneBesonderes(s.mitte, g, { x, y, w, d, h }, dach, stufe, st.akzent)); };
  if (g.form === 'giebel') { // Das Dach bleibt immer oben, neue Stockwerke schieben sich darunter.
    haus(s, x, y, w, h, 'giebel', mat, hell, dunkel, an); auf(h);
    giebeldach(s, x, y, w, z, mat[1], an ? [misch(st.dach, '#ffffff', 0.3), st.dach, misch(st.dach, '#0b1a4a', 0.12)] : ['#ffffff', '#e9eff2', '#c6d2da']);
    dachflaeche(q, GIEBEL);
    besonderes(z + GIEBEL);
    vorDemHaus(q); wahrzeichenVorn(q, mitSchwebenden);
    return q;
  }
  if (g.form === 'saeulen') { // Die Säulen werden länger, zum Schluss kommt eine Kuppel dazu. Auf dem Rathaus steht schon der Uhrturm.
    haus(s, x, y, w, h, 'saeulen', an ? [misch(st.dach, '#ffffff', 0.3), st.dach, misch(st.dach, '#0b1a4a', 0.24)] : mat, hell, dunkel, an);
    if (ein) { if (g.id === 'boersensaal' || g.id === 'zentrale') kuppel(q, h, g.id === 'boersensaal'); else glasetage(q, x + ein, y + ein, w - 2 * ein, h, z - h, 0.3); }
  } else if (glatt) haus(s, x, y, w, h, g.form, mat, hell, dunkel, an);
  else {
    haus(s, x, y, w, g.hoehe, g.form, mat, hell, dunkel, an);
    const vordach = g.form === 'laden' && an ? 0.18 : 0;
    if (vordach) s.koerper(x - 0.08, y - 0.08, g.hoehe, w + 0.16, w + 0.3, vordach, TON);
    auf(g.hoehe + vordach);
    if (an) { kappe(q, r); dachHinten(q); }
  }
  besonderes(z);
  if (!glatt && g.form !== 'saeulen') dachVorn(q);
  vorDemHaus(q); wahrzeichenVorn(q, mitSchwebenden);
  return q;
}
export const laternen = ([[3.4, 0.6], [0.6, 3.4]] as const).map(weit);
/** Laternen und, wenn alle Gebäude stehen, eine Lichterkette über dem Platz. */
export function zeichneStrasse(k: number, fertig: boolean, pracht = false): Flaeche[] {
  const s = new Stift(mitte(k));
  if (fertig) kette(s, pracht ? VIERTEL[k].id : undefined);
  for (const [x, y] of laternen) s.lampe(x, y, pracht ? '#ffc800' : undefined, pracht);
  return s.aus;
}
/** Sind alle Häuser eines Viertels ganz ausgebaut, bekommt der Platz ein Mosaik mit goldenem Rand. Liegt unter den Häusern. */
export function zeichnePracht(k: number): Flaeche[] {
  const s = new Stift(mitte(k)), st = stilVon(VIERTEL[k].id, VIERTEL[k].gebaeude[0]), platte = (e: number, f: string, r: number, rand?: string) => s.flaeche(s.umriss(1.35 * WEIT + e, 1.35 * WEIT + e, 1.85 * WEIT - 2 * e, 1.85 * WEIT - 2 * e, r).map((q) => [...q, 0] as [number, number, number]), f, rand ? { s: rand, sw: 1.8 } : {});
  platte(0, '#fbf0d9', 0.5, '#e5a916'); platte(0.16, misch(st.dach, '#ffffff', 0.62), 0.4); platte(0.28, '#fbf0d9', 0.32);
  const [a, b] = welt(s.mitte, 2.275 * WEIT, 2.275 * WEIT), stern = Array.from({ length: 16 }, (_, i) => { const w = (i * Math.PI) / 8, r = i % 2 ? 5 : 12.5; return `${(a + r * Math.cos(w)).toFixed(1)} ${(b + (r / 2) * Math.sin(w)).toFixed(1)}`; });
  s.aus.push({ d: `M${stern.join('L')}Z`, f: '#f2b91d', licht: '#ffd45e' });
  return s.aus;
}
function kette(s: Stift, pracht?: string) {
  const pfosten = [[1.3, 1.3], [3.25, 1.3], [3.25, 3.25], [1.3, 3.25]].map(([x, y]) => welt(s.mitte, x * WEIT, y * WEIT));
  const farben = ['#ffc800', '#ff5c49', '#ffffff', '#ff9ec4', '#7fddaa'];
  for (const [a, b] of pfosten) {
    s.aus.push({ d: `M${a} ${b}V${b - 30}`, s: pracht ? '#e5a916' : '#8a6a4f', sw: pracht ? 2.6 : 2 });
    if (pracht) { const f = stilVon(pracht, VIERTEL[0].gebaeude[0]).akzent; s.aus.push({ d: `M${a} ${b - 27}h9v14l-4.5 -3.6L${a} ${b - 13}Z`, f, licht: misch(f, '#ffffff', 0.2) }); s.kreis(a, b - 32, 2.6, '#ffc800', { licht: '#ffe27a' }); s.schein(a, b - 32, 9, 9, 0.6); }
  }
  pfosten.forEach(([a, b], i) => {
    const [c, d] = pfosten[(i + 1) % 4], tief = 9, bei = (t: number): Punkt => [a + (c - a) * t, b - 30 + (d - b) * t + tief * 4 * t * (1 - t)];
    s.aus.push({ d: `M${a} ${b - 30}Q${(a + c) / 2} ${(b + d) / 2 - 30 + tief * 2} ${c} ${d - 30}`, s: '#3a424d', sw: 0.9 });
    for (let n = 1; n < 6; n++) { const [p, q] = bei(n / 6), f = farben[(n + i) % 5]; s.kreis(p, q + 2, 2.1, f, { licht: misch(f, '#ffffff', 0.35) }); s.schein(p, q + 2, 6.5, 6.5, 0.6); }
  });
}
/** Hier steht das Schild einer Reihe: über dem Viertel, am äußeren Rand. */
export const schildY = (r: number) => reihenmitte(r)[1] - SCHILD_UEBER;
const SCHILD_UEBER = 92;
/** Bodenpunkt und Dachhöhe eines Gebäudes in Weltpunkten, für Tippflächen und Animation. */
export function ortVon(viertel: number, g: Gebaeude, stufe = 0) {
  const [x, y] = eckeVon(g), w = breiteVon(g), { d, z } = wuchs(g, stufe);
  const [cx, cy] = welt(mitte(viertel), x + w / 2, y + w / 2);
  return { x: cx, y: cy, fuss: cy + (w / 2 + d) * E, hoehe: (z + (g.form === 'giebel' ? GIEBEL : 0) + (stufe >= 3 ? 0.3 : 0)) * E };
}
const tiefeVon = (g: Gebaeude) => g.platz[0] + g.platz[1];
export const vonHintenNachVorn = (gs: Gebaeude[]) => [...gs].sort((a, b) => tiefeVon(a) - tiefeVon(b));

/** Neben jedem Viertel liegt ein Park, abwechselnd rechts und links. Hier steht die große Deko. */
export const parkSeite = (k: number) => (istRechts(k) ? -1 : 1);
/** Wiese, Straßen, Felder und Parks. Ändert sich nur mit dem Belag und der großen Deko. */
export function zeichneBoden(platz: Record<string, string>, belegt: string[] = []): Flaeche[] {
  const aus: Flaeche[] = [];
  const zellen: { m: Punkt; k: number | null; seite: number; markt: boolean }[] = [];
  const weg = ABSTAND, breit = ABSTAND * E;
  for (let r = -6; r < VIERTEL.length + 7; r++) for (const off of [-2 * breit, 0, 2 * breit]) {
    const m = reihenmitte(r), k = VIERTEL.findIndex((_, i) => reiheVon(i) === r), park = k >= 0 && belegt.includes(VIERTEL[k].id) && Math.sign(off) === parkSeite(k);
    zellen.push({ m: [m[0] + off, m[1]], k: off === 0 && k >= 0 ? k : null, seite: park ? parkSeite(k) : 0, markt: off === 0 && r === MARKT });
  }
  for (const { m, k, seite, markt } of zellen.sort((a, b) => a.m[1] - b.m[1])) {
    const s = new Stift(m), h = FELD / 2;
    s.flaeche(s.umriss(-weg / 2, -weg / 2, weg, weg, 0.01, 1).map((q) => [...q, 0] as [number, number, number]), '#f4fbf6', { s: '#f4fbf6', sw: 1 });
    s.flaeche(s.umriss(-h, -h, FELD, FELD, 0.8).map((q) => [...q, 0] as [number, number, number]), markt ? '#f6ead7' : k === null ? '#bfeccb' : '#d9f4df');
    if (markt) { pflaster(s); aus.push(...s.aus); continue; }
    if (k === null) for (const [x, y, g] of [[-2, -1.6, 1.15], [2.1, -0.9, 1.05], [-0.8, 0.5, 1.15], [1.2, 1.7, 1]]) if (!seite || Math.hypot(x + seite * 1.83, y - seite * 1.83) > 2.3) s.baum(x * WEIT, y * WEIT, g);
    if (k === null) for (const [x, y] of laternen) s.lampe(x, y);
    if (k !== null) {
      const farbe = platz[VIERTEL[k].id];
      s.flaeche(s.umriss(1.35 * WEIT, 1.35 * WEIT, 1.85 * WEIT, 1.85 * WEIT, 0.5).map((q) => [...q, 0] as [number, number, number]), farbe ? misch(farbe, '#ffffff', 0.35) : '#f4fbf6');
    }
    aus.push(...s.aus);
  }
  return aus;
}
type Stelle = Pick<Deko, 'art' | 'farbe' | 'ort'>;
/** Steht im Park neben dem Viertel und braucht dort Platz. */
export const GROSS: Deko['art'][] = ['spielplatz', 'sportplatz', 'teich', 'windrad', 'riesenrad', 'buehne'];
/** Wo eine Deko im Viertel wirklich steht. Orte jenseits von 4.2 liegen im Park nebenan. */
export const ortVonDeko = ([x, y]: readonly [number, number]): Punkt => { const f = (v: number) => (Math.max(Math.abs(x), Math.abs(y)) > 4.2 ? Math.sign(v) * ABSTAND + (v - Math.sign(v) * 8) * WEIT : v * WEIT); return [f(x), f(y)]; };
export const zeichneDeko = (k: number, d: Stelle): Flaeche[] => zeichneDing(mitte(k), { ...d, ort: ortVonDeko(d.ort) });
export function zeichneDing(m0: Punkt, d: Stelle): Flaeche[] {
  const s = new Stift(m0), [x, y] = d.ort, c = GRUND[d.farbe], [a, b] = welt(m0, x, y);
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
      const [p, q] = welt(m0, x + i, y + j, 0.12);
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
export const eben = (s: Stift, x: number, y: number, w: number, d: number, r: number, f: string, z = 0, extra: Partial<Flaeche> = {}) => s.flaeche(s.umriss(x, y, w, d, r).map((q) => [...q, z] as Punkt3), f, extra);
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
  const { z, d, ein } = wuchs(g, stufe), h = w / 2 + d - ein - (ein ? 0.06 : 0.08);
  if (art === 'fahne') {
    const [a, b] = welt(s.mitte, x - h * 0.55, y - h * 0.55, z);
    s.aus.push({ d: `M${a} ${b}V${b - 30}`, s: '#8a96a0', sw: 1.8 }, { d: `M${a + 1} ${b - 30}Q${a + 7} ${b - 34} ${a + 12} ${b - 30}T${a + 22} ${b - 30}V${b - 17}Q${a + 17} ${b - 14} ${a + 12} ${b - 17}T${a + 1} ${b - 17}Z`, f: c });
    s.kreis(a, b - 31, 1.9, '#ffc800'); s.kreis(a + 11, b - 23.6, 3.4, '#ffffff');
  }
  if (art === 'dachgarten') {
    s.koerper(x - h, y - h, z, 2 * h, 2 * h, 0.09, ['#4fc47e', '#35a865', '#268a51'], 0.2);
    for (const [i, j, f] of [[-0.6, -0.6, '#1fb267'], [0.62, -0.55, c], [-0.6, 0.6, c], [0.6, 0.62, '#1fb267']] as const) { const [a, b] = welt(s.mitte, x + i * h, y + j * h, z + 0.09); s.aus.push({ d: `M${a} ${b}v-5`, s: '#8a6a4f', sw: 1.6 }); s.kreis(a, b - 8, 4.6, f); s.kreis(a - 1.2, b - 9.4, 2.2, misch(f, '#ffffff', 0.35)); }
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

/** Pflaster des Marktplatzes: ein Ring um den Brunnen und vier Wege. */
function pflaster(s: Stift) {
  const [a, b] = s.mitte;
  for (const [x, y, w, d] of [[-FELD / 2, -0.42, FELD, 0.84], [-0.42, -FELD / 2, 0.84, FELD]]) eben(s, x, y, w, d, 0.05, '#fdf8ee');
  s.kreis(a, b, 46, '#fdf8ee', {}, 23); s.kreis(a, b, 38, '#ecdcc2', {}, 19);
}
/** Je Viertel ein Stand auf dem Markt, in Lernreihenfolge. */
const STAENDE: [number, number, Farbname][] = [[-0.15, -2.55, 'gruen'], [-2.55, -0.1, 'gelb'], [2.05, -2.55, 'koralle'], [-2.55, 1.95, 'blau'], [-2.3, -2.35, 'rosa'], [2.6, -0.55, 'gruen']];
export const BRUNNEN = 1.15;
/** Der Marktplatz mit Brunnen. da: In diesen Vierteln steht schon etwas, dafür kommt je ein Stand dazu. */
export function zeichneMarkt(da: boolean[]): Flaeche[] {
  const m = reihenmitte(MARKT), [a, b] = m, c = GRUND.blau, dinge: [number, () => Flaeche[]][] = STAENDE.filter((_, i) => da[i]).map(([x, y, farbe]) => [x + y, () => zeichneDing(m, { art: 'markt', farbe, ort: weit([x, y]) })]);
  const ding = (art: Deko['art'], x: number, y: number, farbe: Farbname) => dinge.push([x + y, () => zeichneDing(m, { art, farbe, ort: weit([x, y]) })]);
  ding('bank', 0.1, 2.5, 'blau'); ding('beet', 2.55, 2.55, 'koralle'); ding('baum', 2.7, 0.95, 'gruen'); ding('baum', -0.95, 2.75, 'gruen');
  dinge.push([0, () => { // Brunnen mit zwei Schalen
    const s = new Stift(m), wasser = misch(c, '#ffffff', 0.55), hell = misch(c, '#ffffff', 0.78), r = BRUNNEN;
    s.schatten(-r, -r, 2 * r, 2 * r, 0.5, r - 0.001);
    s.koerper(-r, -r, 0, 2 * r, 2 * r, 0.36, TON, r - 0.001);
    s.kreis(a, b - 0.38 * E, (r - 0.14) * E * 1.36, wasser, { licht: '#7FA6FF' }, (r - 0.14) * E * 0.68);
    s.koerper(-0.18, -0.18, 0.36, 0.36, 0.36, 0.72, TON, 0.179);
    s.koerper(-0.5, -0.5, 1.02, 1, 1, 0.16, TON, 0.499);
    s.kreis(a, b - 1.2 * E, 10.2, hell, { licht: '#A9C3FF' }, 5.1);
    s.koerper(-0.1, -0.1, 1.18, 0.2, 0.2, 0.42, TON, 0.099);
    for (const q of [-1, 1]) s.aus.push({ d: `M${a + q * 10} ${b - 20}Q${a + q * 17} ${b - 21} ${a + q * 18.5} ${b - 6}`, s: hell, sw: 2.2 });
    s.aus.push({ d: `M${a - 1} ${b - 16.5}Q${a - 2} ${b - 10} ${a - 1} ${b - 3}`, s: hell, sw: 2.2 });
    s.schein(a, b - 8, 40, 26, 0.6);
    return s.aus;
  }]);
  const s = new Stift(m);
  for (const [x, y] of laternen) s.lampe(x, y);
  return [...dinge.sort((p, q) => p[0] - q[0]).flatMap(([, f]) => f()), ...s.aus];
}
/** Züge, die es nur für Scheine gibt: einer aus Licht, einer schwebt. */
function besondererZug(art: 'licht' | 'magnet', m: Punkt): Flaeche[] {
  const s = new Stift(m), licht = art === 'licht', b = 0.54, z0 = licht ? 0.08 : 0.3, wand: Material = licht ? ['#46527c', '#2b3557', '#1d2542'] : ['#ffffff', '#eef8f7', '#bcdcdb'];
  for (const [i, y] of [-2.42, -0.78, 0.86].entries()) {
    const c = licht ? ['#ff5cb8', '#ffc800', '#2ee6ff'][i] : '#39e6cf', strich = (z: number, h: number) => s.flaeche([[b / 2, y + 0.06, z], [b / 2, y + 1.48, z], [b / 2, y + 1.48, z + h], [b / 2, y + 0.06, z + h]], c, { licht: c });
    eben(s, -b / 2, y, b + 0.18, 1.5, 0.1, '#0b5a33', 0, { o: 0.14 });
    if (!licht) { eben(s, -b / 2 + 0.02, y + 0.06, b, 1.42, 0.1, '#39e6cf', 0.02, { o: 0.55, licht: '#39e6cf' }); const [u, v] = welt(m, 0, y + 0.75); s.schein(u, v, 22, 11, 0.9); }
    s.koerper(-b / 2, y, z0, b, 1.54, 0.56, wand, i === 2 ? 0.26 : 0.1);
    s.koerper(-b / 2 + 0.05, y + 0.06, z0 + 0.56, b - 0.1, 1.4, 0.1, wand, 0.14);
    s.fenster('r', b / 2, licht ? [y + 0.14, y + 0.46, y + 0.78, y + 1.1] : [y + 0.16], [z0 + 0.28], licht ? 0.23 : 1.2, 0.2, licht ? '#8fa4e0' : '#274a63', true);
    strich(z0 + 0.08, 0.07); if (licht) strich(z0 + 0.5, 0.05);
    const r = s.umriss(-b / 2 + 0.05, y + 0.06, b - 0.1, 1.4, 0.14, 4); if (licht) s.aus.push({ d: 'M' + r.map((q) => s.p(q[0], q[1], z0 + 0.66)).join('L') + 'Z', s: c, sw: 1.3, licht: c });
  }
  s.fenster('l', 2.4, [-0.17], [z0 + 0.28], 0.34, 0.22, licht ? '#8fa4e0' : '#274a63', true);
  const [a, c] = welt(m, 0, 3, 0); s.schein(a, c, 16, 8, 0.9);
  return s.aus;
}
/** Der Zug, drei Wagen lang, Mitte bei [0, 0]. Er fährt nach links unten. */
export function zeichneZug(farbe: string = GRUND.blau, m: Punkt = [0, 0]): Flaeche[] {
  if (farbe === 'licht' || farbe === 'magnet') return besondererZug(farbe, m);
  const s = new Stift(m), blau = material(farbe), b = 0.52;
  for (const [i, y] of [-2.42, -0.78, 0.86].entries()) {
    eben(s, -b / 2, y, b + 0.18, 1.5, 0.1, '#0b5a33', 0, { o: 0.14 });
    s.koerper(-b / 2, y, 0.08, b, 1.54, 0.62, blau, i === 2 ? 0.2 : 0.09);
    s.koerper(-b / 2 + 0.04, y + 0.05, 0.7, b - 0.08, 1.44, 0.07, TON, 0.1);
    s.fenster('r', b / 2, [y + 0.14, y + 0.46, y + 0.78, y + 1.1], [0.36], 0.23, 0.22, '#dfe9ff', true);
    s.flaeche([[b / 2, y + 0.08, 0.2], [b / 2, y + 1.44, 0.2], [b / 2, y + 1.44, 0.26], [b / 2, y + 0.08, 0.26]], '#ffc800');
  }
  s.fenster('l', 2.4, [-0.16], [0.36], 0.32, 0.24, '#ffffff', true);
  const [a, c] = welt([0, 0], 0, 3, 0); s.schein(a, c, 14, 7, 0.8);
  return s.aus;
}
