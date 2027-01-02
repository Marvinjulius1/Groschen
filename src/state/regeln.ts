/** Alle Spielregeln an einer Stelle: ohne React, ohne Speicher, dadurch direkt testbar (tests/). */
import { PRO_OFFEN } from '@/config/marke';
import { PREIS_PLATZ } from '@/config/spiel';
import { BAHNHOF_STUFEN, BAHNHOF_TEILE, BEWOHNER, DEKO, EREIGNISSE, gebaeudeZuLektion, lektion as lektionZu, LEUCHTEN, MYTHEN, OUTFITS, SELTENES, VIERTEL } from '@/content';
import { geuebtAm, mitFrische, type Frische } from './auffrischen';
import { aufgestellt, bahnhofStufe, gutschriftFuer, kannAusbauen, leuchtetBald, mitLerntag, scheine } from './bahnhof';
import { ERFOLGE, istFrei, neueErfolge } from './erfolge';
import { AUS, lerntag, neuere, type Flamme } from './flamme';
import type { Ziel } from './ziel';

export type Modus = 'lektion' | 'wiederholung' | 'profi';
export const STUFE: Record<Modus, 1 | 2 | 3> = { lektion: 1, wiederholung: 2, profi: 3 };
/** Beim ersten Mal gibt es den vollen Betrag, danach einen kleinen fürs Üben. */
const LOHN: Record<Modus, number> = { lektion: 40, wiederholung: 25, profi: 35 };
const LOHN_UEBEN = 5;
/** So viele Groschen gibt es in 24 Stunden höchstens fürs Üben, ohne den Bonus. Der Server rechnet genauso (abgleichen). */
const UEBEN_HOECHSTENS = 100, TAG_MS = 86400000;
/** Die erste Übungsrunde am Tag bringt mehr. */
const LOHN_MIX = 10, BONUS_MIX = 20, LOHN_MYTHOS = 2, LOHN_SCHRITT = 15, LOHN_EREIGNIS = 5, LOHN_KAPITEL = 10;
export const KI_FRAGEN_FREI = 5;

/** Eine angefangene Lektion, damit man später genau dort weitermachen kann. */
export interface Angefangen { lektion: string; modus: Modus; i: number; schritte: string[] }

/** Was der Server noch erfahren muss. Jedes Ereignis hat eine eigene Kennung und zählt dort höchstens einmal. */
export type Ereignis = { id: string } & (
  | { t: 'geschafft'; lektion: string; modus: Modus; rechnungen: number; gerettet: number; /** Der Tag auf diesem Handy, JJJJ-M-T. */ tag?: string; flamme?: Flammenstand; /** Was es fürs Üben gab. Nur für die Anzeige, der Server rechnet selbst. */ ueben?: number } | { t: 'mix'; rechnungen: number; gerettet: number; tag?: string; flamme?: Flammenstand; ueben?: number; /** Tag, für den es den Bonus gab. */ bonus?: string }
  | { t: 'mythos'; ref: string } | { t: 'ereignis'; ref: string } | { t: 'deko'; ref: string } | { t: 'schritte'; n: number } | { t: 'sonder'; ref: string } | { /** Bauplatz für diese Lektion gekauft. */ t: 'platz'; ref: string });
type Flammenstand = Pick<Flamme, 'reihe' | 'rekord' | 'tage' | 'letzter'>;
/** Der Teil des Stands, den der Server verwaltet. */
export interface ServerStand { id: string; groschen: number; stufen: Record<string, number>; deko: string[]; erfolge: Record<string, string>; mythen: string[]; ereignisse?: string[]; /** Was am Bahnhof steht. */ bahnhof?: string[]; /** Lerntage je Woche. */ lernwochen?: Record<string, number>; /** Scheine aus der alten Rechnung. */ gutschrift?: number; /** Gekaufte Bauplätze (Lektionen). */ frei?: string[]; /** Letzter Tag mit Übungsbonus. */ uebung?: string | null; /** Belohnte Schritte im echten Leben. Welche es waren, weiß der Server nicht. */ schritte?: number; /** Sieht nur man selbst. Der Server merkt sie sich für das nächste Handy. */ flamme?: Flammenstand | null; avatar?: { zubehoer?: string[] }; zaehler: { rechnungen: number; gerettet: number } }

/** Die Anleitung ist durch oder übersprungen. */
export const FERTIG = 9;
/** Aussehen der App. 'auto' folgt den Einstellungen des Handys. */
export type Aussehen = 'auto' | 'hell' | 'dunkel';
export interface Stand {
  v: 1; begruesst: boolean; groschen: number; stufen: Record<string, number>; deko: string[];
  /** Fragen, die beim letzten ersten Versuch noch nicht saßen: "lektion/frage". Der Übungsmix nimmt sie zuerst. */
  wackler: string[];
  /** Wann wo zuletzt geübt wurde, für die Nachfragen an den Gebäuden. Bleibt auf dem Gerät. */ frische: Frische;
  /** rechnungen: aus der Zeit mit Rechenaufgaben, zählt nicht mehr weiter. */
  zaehler: { rechnungen: number; gerettet: number; mixe: number };
  /** Abzeichen mit Datum. Einmal verdient, bleiben sie für immer. */
  erfolge: Record<string, string>; erfolgeNeu: string[];
  mythen: Record<string, boolean>; missionen: string[]; /** So viele Schritte wurden schon belohnt. Abhaken, wegnehmen und neu abhaken bringt nichts. */ schritte: number;
  /** Lerntage hintereinander. traegt: Was Groschen gerade anhat, höchstens ein Teil je Platz. kleidOffen: Das weiß der Server noch nicht. */
  flamme: Flamme; traegt: string[]; kleidOffen: boolean;
  /** Was am Bahnhof steht. bahnhofOffen: Das weiß der Server noch nicht. */ bahnhof: string[]; bahnhofOffen: boolean;
  /** Lerntage je Woche, siehe mitLerntag. */ lernwochen: Record<string, number>; /** Scheine aus der Zeit vor Januar 2027. */ gutschrift: number;
  /** Neue Gebäude an diesem Tag, ohne gekaufte Bauplätze. frei: Lektionen mit gekauftem Bauplatz. */ bauten: { tag: string; n: number }; frei: string[];
  /** Schritt der Anleitung, ab FERTIG ist sie vorbei. */ anleitung: number;
  /** An diesem Tag gab es zuletzt den Bonus für die erste Übungsrunde. */ uebung: string | null;
  /** Gesehene Stadtereignisse und Kapitel der Nachbarn mit Datum. */
  ereignisse: Record<string, string>; angefangen: Angefangen | null;
  /** Kennung des Kontos, zu dem dieser Stand gehört. hatteKonto: Hier war schon einmal jemand angemeldet. */
  konto: string | null; hatteKonto: boolean; warteliste: Ereignis[]; offen: { rechnungen: number; gerettet: number };
  /** Übungsgroschen der letzten 24 Stunden mit Zeitpunkt (ms). */ geuebt: { am: number; n: number }[];
  ki: { tag: string; anzahl: number }; einstellungen: { ton: boolean; haptik: boolean; ruhig: boolean; aussehen: Aussehen; /** Was gerade ansteht, bestimmt die Reihenfolge. Bleibt auf dem Gerät. */ ziel?: Ziel; /** Uhrzeit HH:MM oder aus. Bleibt auf dem Gerät. */ erinnerung?: string | null; erinnerungGefragt?: boolean };
}
export const START: Stand = { v: 1, begruesst: false, groschen: 0, stufen: {}, deko: [], wackler: [], frische: {}, zaehler: { rechnungen: 0, gerettet: 0, mixe: 0 }, erfolge: {}, erfolgeNeu: [], mythen: {}, missionen: [], schritte: 0, ereignisse: {}, flamme: AUS, traegt: [], kleidOffen: false, bahnhof: [], bahnhofOffen: false, lernwochen: {}, gutschrift: 0, bauten: { tag: '', n: 0 }, frei: [], anleitung: 0, uebung: null, angefangen: null, konto: null, hatteKonto: false, warteliste: [], offen: { rechnungen: 0, gerettet: 0 }, geuebt: [], ki: { tag: '', anzahl: 0 }, einstellungen: { ton: true, haptik: true, ruhig: false, aussehen: 'auto' } };

/** eid: Kennung für den Abgleich, vergibt der StandProvider. */
export type Aktion = { eid?: string } & (
  | { t: 'geladen'; stand: Stand } | { t: 'begruesst' } | { t: 'geschafft'; lektion: string; modus: Modus; /** Nur beim Abgleich: was es fürs Üben schon gab. */ ueben?: number; /** Nur beim Abgleich: der Tag von damals. */ tag?: string }
  | { t: 'mix'; /** Nachfrage an diesem Gebäude statt bunt gemischt. */ haus?: string; /** Nur beim Abgleich: der gemeldete Tag, leer ohne Bonus. */ bonus?: string; ueben?: number; tag?: string } | { t: 'antwort'; frage: string; richtig: boolean } | { t: 'angefangen'; stelle: Angefangen | null }
  | { t: 'mythos'; id: string; antwort: boolean } | { t: 'mission'; lektion: string } | { t: 'ereignis'; id: string } | { t: 'erfolgeGesehen' } | { /** Sonderaufgabe geschafft. */ t: 'sonder'; id: string } | { t: 'anziehen' | 'ausziehen'; id: string } | { t: 'kleidGesichert'; traegt: string[] }
  | { t: 'aufstellen' | 'wegstellen'; id: string } | { t: 'bahnhofGesichert'; bahnhof: string[] } | { t: 'platz'; lektion: string } | { t: 'anleitung'; schritt: number }
  | { t: 'deko'; id: string } | { t: 'ki' } | { t: 'einstellung'; name: 'ton' | 'haptik' | 'ruhig' } | { t: 'aussehen'; wert: Aussehen } | { t: 'erinnerung'; uhrzeit?: string | null } | { t: 'ziel'; ziel: Ziel } | { t: 'neustart' }
  | { t: 'server'; stand: ServerStand; erledigt: string[] } | { t: 'abgemeldet' } | { t: 'kontoGeloescht'; behalten: boolean });

export const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

const ueben = (s: Stand, n: number) => (s.geuebt.reduce((x, y) => x + (Date.now() - y.am < TAG_MS ? y.n : 0), 0) + n <= UEBEN_HOECHSTENS ? n : 0);
const merke = (s: Stand, n: number) => (n ? [...s.geuebt.filter((x) => Date.now() - x.am < TAG_MS), { am: Date.now(), n }] : s.geuebt);

/** Was bringt dieser Abschluss? Eine Stufe kann nur steigen, nie fallen. */
export function belohnung(s: Stand, lektion: string, modus: Modus) {
  const g = gebaeudeZuLektion(lektion);
  const alt = g ? (s.stufen[g.id] ?? 0) : 0;
  const neu = Math.max(alt, STUFE[modus] === alt + 1 ? alt + 1 : alt);
  return { gebaeude: g, alt, neu, groschen: neu > alt ? LOHN[modus] : ueben(s, LOHN_UEBEN) };
}

/** Reine Funktion: alter Stand plus Aktion ergibt neuen Stand. Verdiente Abzeichen kommen automatisch dazu. */
export function weiter(s: Stand, a: Aktion): Stand {
  // Der Lerntag zählt nur hier. Beim Abgleich wird Altes nachgespielt, das ist kein neuer Tag.
  let m = schritt(s, a);
  if (a.t === 'geschafft' || a.t === 'mix') m = { ...m, flamme: lerntag(m.flamme, heute()) };
  const n = melden(s, m, a);
  if (n === s || a.t === 'neustart') return n;
  const neu = neueErfolge(n);
  if (!neu.length) return n;
  // Beim Laden und beim Abgleich werden Abzeichen still nachgetragen.
  return { ...n, erfolge: { ...n.erfolge, ...Object.fromEntries(neu.map((e) => [e, heute()])) }, erfolgeNeu: a.t === 'geladen' || a.t === 'server' ? n.erfolgeNeu : [...n.erfolgeNeu, ...neu] };
}
/** Mit Konto kommt jede Änderung zusätzlich auf die Warteliste. Ohne Konto übernimmt der Server später den ganzen Stand. */
function melden(s: Stand, n: Stand, a: Aktion): Stand {
  if (!n.konto || !a.eid || n === s) return n;
  const dazu = (e: Ereignis, leer = false): Stand => ({ ...n, warteliste: [...n.warteliste, e], offen: leer ? START.offen : n.offen });
  const { reihe, rekord, tage, letzter } = n.flamme, flamme = { reihe, rekord, tage, letzter }, geuebt = n.geuebt === s.geuebt ? 0 : n.geuebt.at(-1)!.n;
  switch (a.t) {
    case 'geschafft': return dazu({ id: a.eid, t: 'geschafft', lektion: a.lektion, modus: a.modus, ...n.offen, tag: heute(), flamme, ueben: geuebt }, true);
    case 'mix': return dazu({ id: a.eid, t: 'mix', ...n.offen, tag: heute(), flamme, ueben: geuebt, ...(n.uebung !== s.uebung && n.uebung ? { bonus: n.uebung } : {}) }, true);
    case 'mythos': return dazu({ id: a.eid, t: 'mythos', ref: a.id });
    case 'ereignis': return dazu({ id: a.eid, t: 'ereignis', ref: a.id });
    case 'deko': return dazu({ id: a.eid, t: 'deko', ref: a.id });
    case 'platz': return dazu({ id: a.eid, t: 'platz', ref: a.lektion });
    case 'sonder': return dazu({ id: a.eid, t: 'sonder', ref: a.id });
    case 'mission': return dazu({ id: a.eid, t: 'schritte', n: n.missionen.length });
    default: return n;
  }
}
/** Der Server hat recht. Was er noch nicht kennt, kommt obendrauf, damit auf dem Bildschirm nichts verschwindet. */
function vomServer(s: Stand, x: ServerStand, erledigt: string[]): Stand {
  const meins = s.konto === x.id, rest = meins ? s.warteliste.filter((e) => !erledigt.includes(e.id)) : [], offen = meins ? s.offen : START.offen;
  // Ein fremder Stand auf dem Gerät darf sich nie mit diesem Konto mischen.
  const basis = !s.konto || meins ? s : { ...START, einstellungen: s.einstellungen };
  const n: Stand = { ...basis, begruesst: true, konto: x.id, hatteKonto: true, groschen: x.groschen, stufen: x.stufen, deko: x.deko, erfolge: x.erfolge, warteliste: rest, offen,
    lernwochen: x.lernwochen ?? basis.lernwochen, gutschrift: x.gutschrift ?? basis.gutschrift, frei: x.frei ?? [],
    // Wer auf einem neuen Handy schon Häuser mitbringt, kennt die Stadt. Wer sie hier noch mal gestartet hat, behält sie.
    anleitung: Object.keys(x.stufen).length && !Object.keys(basis.stufen).length ? FERTIG : basis.anleitung,
    schritte: x.schritte ?? 0, flamme: neuere(basis.flamme, x.flamme), uebung: basis.uebung === heute() ? basis.uebung : (x.uebung ?? null), ereignisse: Object.fromEntries((x.ereignisse ?? []).map((e) => [e, basis.ereignisse[e] ?? ''])),
    mythen: Object.fromEntries(x.mythen.map((m) => [m, basis.mythen[m] ?? true])), zaehler: { ...basis.zaehler, rechnungen: x.zaehler.rechnungen + offen.rechnungen, gerettet: x.zaehler.gerettet + offen.gerettet } };
  const fertig = rest.reduce((z, e) => {
    if (e.t === 'geschafft' || e.t === 'mix') { const tag = e.tag ?? e.flamme?.letzter ?? '', y = schritt(z, e.t === 'mix' ? { t: 'mix', tag, bonus: e.bonus ?? '', ueben: e.ueben ?? LOHN_MIX } : { t: 'geschafft', tag, lektion: e.lektion, modus: e.modus, ueben: e.ueben ?? LOHN_UEBEN }); return { ...y, angefangen: z.angefangen, bauten: z.bauten, zaehler: { ...z.zaehler, rechnungen: z.zaehler.rechnungen + e.rechnungen, gerettet: z.zaehler.gerettet + e.gerettet } }; }
    if (e.t === 'mythos') return schritt(z, { t: 'mythos', id: e.ref, antwort: basis.mythen[e.ref] ?? true });
    if (e.t === 'platz') return schritt(z, { t: 'platz', lektion: e.ref });
    if (e.t === 'sonder') return schritt(z, { t: 'sonder', id: e.ref });
    if (e.t === 'schritte') return mitSchritten(z, e.n);
    if (e.t === 'ereignis') return { ...schritt(z, { t: 'ereignis', id: e.ref }), ...(basis.ereignisse[e.ref] ? { ereignisse: { ...z.ereignisse, [e.ref]: basis.ereignisse[e.ref] } } : {}) };
    return schritt(z, { t: 'deko', id: e.ref });
  }, n);
  // Was hier zuletzt geändert wurde, gilt. Sonst kommt das Zubehör vom Server, zum Beispiel auf einem neuen Handy.
  const uebernommen = !s.konto && basis.traegt.length > 0, kleidOffen = basis.kleidOffen || uebernommen;
  // Hat der Server einen Kauf abgelehnt, trägt Groschen das Teil auch nicht mehr.
  const bahnhofOffen = basis.bahnhofOffen || (!s.konto && basis.bahnhof.length > 0);
  return mitFrische({ ...fertig, bahnhofOffen, bahnhof: (bahnhofOffen ? basis.bahnhof : x.bahnhof ?? basis.bahnhof).filter((id) => fertig.deko.includes(id)), kleidOffen, traegt: (kleidOffen ? basis.traegt : x.avatar?.zubehoer ?? basis.traegt).filter((id) => fertig.deko.includes(id)) }, heute());
}
/** Jeder weitere Schritt im echten Leben wird einmal belohnt. */
const mitSchritten = (s: Stand, n: number): Stand => (n > s.schritte ? { ...s, schritte: n, groschen: s.groschen + (n - s.schritte) * LOHN_SCHRITT } : s);
function schritt(s: Stand, a: Aktion): Stand {
  switch (a.t) {
    case 'geladen': return a.stand;
    case 'begruesst': return { ...s, begruesst: true };
    case 'geschafft': {
      const b = belohnung(s, a.lektion, a.modus);
      const geuebt = b.neu === b.alt, lohn = geuebt ? a.ueben ?? b.groschen : b.groschen;
      const neuGebaut = b.alt === 0 && b.neu === 1 && !s.frei.includes(a.lektion), bauten = neuGebaut ? { tag: heute(), n: neueHeute(s) + 1 } : s.bauten;
      return { ...s, bauten, frische: b.gebaeude ? geuebtAm(s.frische, b.gebaeude.id, a.tag ?? heute()) : s.frische, lernwochen: b.gebaeude ? mitLerntag(s.lernwochen, a.tag ?? heute()) : s.lernwochen, angefangen: s.angefangen?.lektion === a.lektion ? null : s.angefangen, geuebt: geuebt && a.ueben === undefined ? merke(s, lohn) : s.geuebt, groschen: s.groschen + lohn, stufen: b.gebaeude ? { ...s.stufen, [b.gebaeude.id]: b.neu } : s.stufen };
    }
    case 'mix': {
      const tag = a.bonus ?? (s.uebung === heute() ? '' : heute()), lohn = a.ueben ?? ueben(s, LOHN_MIX);
      return { ...s, frische: a.haus && s.stufen[a.haus] > 0 ? geuebtAm(s.frische, a.haus, heute()) : s.frische, lernwochen: mitLerntag(s.lernwochen, a.tag ?? heute()), uebung: tag || s.uebung, geuebt: a.ueben === undefined ? merke(s, lohn) : s.geuebt, groschen: s.groschen + lohn + (tag ? BONUS_MIX : 0), zaehler: { ...s.zaehler, mixe: s.zaehler.mixe + 1 } };
    }
    case 'antwort': {
      const wackelte = s.wackler.includes(a.frage);
      const zaehler = !a.richtig ? s.zaehler : { ...s.zaehler, gerettet: s.zaehler.gerettet + (wackelte ? 1 : 0) };
      const offen = s.konto ? { ...s.offen, gerettet: s.offen.gerettet + zaehler.gerettet - s.zaehler.gerettet } : s.offen;
      return { ...s, zaehler, offen, wackler: a.richtig ? (wackelte ? s.wackler.filter((x) => x !== a.frage) : s.wackler) : wackelte ? s.wackler : [...s.wackler, a.frage] };
    }
    case 'angefangen': return { ...s, angefangen: a.stelle };
    case 'mythos': return a.id in s.mythen || !MYTHEN.some((m) => m.id === a.id) ? s : { ...s, mythen: { ...s.mythen, [a.id]: a.antwort }, groschen: s.groschen + LOHN_MYTHOS };
    case 'mission': {
      if (s.missionen.includes(a.lektion)) return { ...s, missionen: s.missionen.filter((x) => x !== a.lektion) };
      const g = gebaeudeZuLektion(a.lektion);
      if (!g || !(s.stufen[g.id] > 0)) return s; // Erst die Lektion, dann der Schritt.
      const missionen = [...s.missionen, a.lektion];
      return mitSchritten({ ...s, missionen }, missionen.length);
    }
    case 'ereignis': {
      const lohn = EREIGNISSE.some((e) => e.id === a.id) ? LOHN_EREIGNIS : KAPITEL.includes(a.id) ? LOHN_KAPITEL : 0;
      return a.id in s.ereignisse || !lohn ? s : { ...s, ereignisse: { ...s.ereignisse, [a.id]: heute() }, groschen: s.groschen + lohn };
    }
    case 'anziehen': return !s.deko.includes(a.id) ? s : { ...s, traegt: angezogen(s.traegt, a.id), kleidOffen: true };
    case 'ausziehen': return { ...s, traegt: s.traegt.filter((x) => x !== a.id), kleidOffen: true };
    case 'kleidGesichert': return a.traegt.join() === s.traegt.join() ? { ...s, kleidOffen: false } : s;
    case 'aufstellen': return !s.deko.includes(a.id) ? s : { ...s, bahnhof: aufgestellt(s.bahnhof, a.id), bahnhofOffen: true };
    case 'wegstellen': return { ...s, bahnhof: s.bahnhof.filter((x) => x !== a.id), bahnhofOffen: true };
    case 'bahnhofGesichert': return a.bahnhof.join() === s.bahnhof.join() ? { ...s, bahnhofOffen: false } : s;
    case 'platz': {
      const g = gebaeudeZuLektion(a.lektion);
      return !g || s.stufen[g.id] > 0 || s.frei.includes(a.lektion) || s.groschen < PREIS_PLATZ ? s : { ...s, groschen: s.groschen - PREIS_PLATZ, frei: [...s.frei, a.lektion] };
    }
    case 'anleitung': return s.anleitung === a.schritt ? s : { ...s, anleitung: a.schritt };
    case 'sonder': { const e = ERFOLGE.find((x) => x.id === a.id); return e && istFrei(e, s) ? { ...s, erfolge: { ...s.erfolge, [a.id]: heute() } } : s; }
    case 'erfolgeGesehen': return s.erfolgeNeu.length ? { ...s, erfolgeNeu: [] } : s;
    case 'deko': {
      const stufe = BAHNHOF_STUFEN.findIndex((x) => x.id === a.id) + 1, teil = BAHNHOF_TEILE.find((x) => x.id === a.id);
      if (stufe) return stufe !== bahnhofStufe(s.deko) + 1 || !kannAusbauen(s) ? s : { ...s, deko: [...s.deko, a.id] };
      if (teil && (teil.ab > bahnhofStufe(s.deko) || (!!teil.scheine && scheine(s) < teil.scheine))) return s;
      const licht = LEUCHTEN.find((x) => x.id === a.id), kleid = OUTFITS.find((x) => x.id === a.id);
      if (licht) return s.deko.includes(a.id) || !leuchtetBald(s.stufen, licht.viertel) || scheine(s) < licht.scheine ? s : { ...s, deko: [...s.deko, a.id] };
      if (kleid?.scheine && scheine(s) < kleid.scheine) return s;
      const extra = teil ?? [...OUTFITS, ...SELTENES].find((x) => x.id === a.id);
      if (extra) return s.deko.includes(a.id) || s.groschen < extra.preis ? s : { ...s, groschen: s.groschen - extra.preis, deko: [...s.deko, a.id] };
      const d = DEKO.find((x) => x.id === a.id);
      if (!d || !dekoOffen(s.stufen, d) || (d.pro && !PRO_OFFEN) || s.deko.includes(a.id) || s.groschen < d.preis) return s;
      return { ...s, groschen: s.groschen - d.preis, deko: [...s.deko, a.id] };
    }
    case 'ki': return { ...s, ki: s.ki.tag === heute() ? { ...s.ki, anzahl: s.ki.anzahl + 1 } : { tag: heute(), anzahl: 1 } };
    case 'einstellung': return { ...s, einstellungen: { ...s.einstellungen, [a.name]: !s.einstellungen[a.name] } };
    case 'aussehen': return { ...s, einstellungen: { ...s.einstellungen, aussehen: a.wert } };
    // Ohne Uhrzeit: nur merken, dass gefragt wurde.
    case 'erinnerung': return { ...s, einstellungen: { ...s.einstellungen, erinnerungGefragt: true, ...(a.uhrzeit === undefined ? {} : { erinnerung: a.uhrzeit }) } };
    case 'ziel': return { ...s, einstellungen: { ...s.einstellungen, ziel: a.ziel } };
    case 'neustart': return { ...START, hatteKonto: s.hatteKonto, einstellungen: s.einstellungen };
    case 'server': return vomServer(s, a.stand, a.erledigt);
    case 'abgemeldet': return { ...START, begruesst: true, anleitung: FERTIG, hatteKonto: true, einstellungen: s.einstellungen };
    case 'kontoGeloescht': return a.behalten ? { ...s, konto: null, hatteKonto: true, warteliste: [], offen: START.offen } : { ...START, begruesst: true, anleitung: FERTIG, hatteKonto: true, einstellungen: s.einstellungen };
  }
}

/** Zieht ein Teil an. Was vorher am selben Platz war, kommt weg. */
export const angezogen = (traegt: string[], id: string) => { const platz = (x: string) => OUTFITS.find((o) => o.id === x)?.platz; return [...traegt.filter((x) => platz(x) !== platz(id)), id]; };

/** Ergänzt gespeicherte Stände um Felder, die es beim Speichern noch nicht gab. */
export const ergaenzt = ({ outfit, uebungstage, ...d }: Partial<Stand> & { /** Bis Dezember 2026 gab es nur ein Teil. */ outfit?: string | null; /** Bis Januar 2027. */ uebungstage?: number }): Stand => {
  const lernwochen = d.lernwochen ?? (d.flamme?.verlauf ?? []).reduce(mitLerntag, {});
  return mitFrische({ ...START, ...d, lernwochen, gutschrift: d.gutschrift ?? gutschriftFuer({ ...START, ...d, lernwochen }, uebungstage ?? 0), anleitung: d.anleitung ?? (d.begruesst ? FERTIG : 0), traegt: d.traegt ?? (outfit ? [outfit] : []), kleidOffen: d.kleidOffen ?? !!outfit, wackler: (d.wackler ?? []).filter(gibtEs), flamme: { ...AUS, ...d.flamme }, offen: { ...START.offen, ...d.offen }, zaehler: { ...START.zaehler, ...d.zaehler }, einstellungen: { ...START.einstellungen, ...d.einstellungen } }, heute());
};
/** Fragen, die es nach einem Update nicht mehr gibt, würden sonst für immer als offen gezählt. */
const gibtEs = (w: string) => { const [l, id] = w.split('/'), x = lektionZu(l); return !!x && [...x.fragen, ...x.wiederholung, ...x.profi].some((q) => q.id === id); };
/** Neue Gebäude heute, die auf die Tagesgrenze zählen. */
export const neueHeute = (s: Stand) => (s.bauten.tag === heute() ? s.bauten.n : 0);
/** Sind die Bauplätze für heute voll? Gebautes, Angefangenes und Gekauftes geht immer. */
export const tagVoll = (s: Stand, lektion: string, grenze: number) => {
  const g = gebaeudeZuLektion(lektion);
  return grenze > 0 && !!g && !(s.stufen[g.id] > 0) && s.angefangen?.lektion !== lektion && !s.frei.includes(lektion) && neueHeute(s) >= grenze;
};
/** Was die nächste Übungsrunde bringt. */
export const lohnMix = (s: Stand) => ueben(s, LOHN_MIX) + (s.uebung === heute() ? 0 : BONUS_MIX);
export const LOHN_FEST = { mix: LOHN_MIX, bonus: BONUS_MIX, mythos: LOHN_MYTHOS, schritt: LOHN_SCHRITT, ereignis: LOHN_EREIGNIS, kapitel: LOHN_KAPITEL };
const KAPITEL = BEWOHNER.flatMap((b) => b.kapitel.map((_, i) => `${b.id}-${i + 1}`));
/** Deko gibt es, sobald im Viertel das erste Gebäude steht. Für ein Dach muss genau dieses Haus stehen. */
export const dekoOffen = (stufen: Record<string, number>, d: { viertel: string; haus?: string }) => d.haus ? stufen[d.haus] > 0 : viertelBegonnen(stufen, d.viertel);
export const viertelBegonnen = (stufen: Record<string, number>, id: string) => !!VIERTEL.find((v) => v.id === id)?.gebaeude.some((g) => stufen[g.id] > 0);
export const viertelFertig = (stufen: Record<string, number>, id: string) => !!VIERTEL.find((v) => v.id === id)?.gebaeude.every((g) => stufen[g.id] > 0);
/** Je mehr du kannst, desto mehr Leute ziehen in deine Stadt. */
export const einwohner = (s: Pick<Stand, 'stufen'>) => Object.values(s.stufen).reduce((n, x) => n + ([0, 14, 32, 60][x] ?? 0), 0);
export const kiUebrig = (s: Stand) => Math.max(0, KI_FRAGEN_FREI - (s.ki.tag === heute() ? s.ki.anzahl : 0));
