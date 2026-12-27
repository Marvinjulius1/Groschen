/** Alle Spielregeln an einer Stelle: ohne React, ohne Speicher, dadurch direkt testbar (tests/). */
import { PRO_OFFEN } from '@/config/marke';
import { DEKO, gebaeudeZuLektion, MYTHEN } from '@/content';
import { neueErfolge } from './erfolge';

export type Modus = 'lektion' | 'wiederholung' | 'profi';
export const STUFE: Record<Modus, 1 | 2 | 3> = { lektion: 1, wiederholung: 2, profi: 3 };
/** Beim ersten Mal gibt es den vollen Betrag, danach einen kleinen fürs Üben. */
const LOHN: Record<Modus, number> = { lektion: 40, wiederholung: 25, profi: 35 };
const LOHN_UEBEN = 5;
const LOHN_MIX = 10, LOHN_MYTHOS = 2;
export const KI_FRAGEN_FREI = 5;

/** Eine angefangene Lektion, damit man später genau dort weitermachen kann. */
export interface Angefangen { lektion: string; modus: Modus; i: number; schritte: string[] }

export interface Stand {
  v: 1; begruesst: boolean; groschen: number; stufen: Record<string, number>; deko: string[];
  /** Fragen, die beim letzten ersten Versuch noch nicht saßen: "lektion/frage". Der Übungsmix nimmt sie zuerst. */
  wackler: string[];
  zaehler: { rechnungen: number; gerettet: number; mixe: number };
  /** Abzeichen mit Datum. Einmal verdient, bleiben sie für immer. */
  erfolge: Record<string, string>; erfolgeNeu: string[];
  mythen: Record<string, boolean>; missionen: string[]; angefangen: Angefangen | null;
  ki: { tag: string; anzahl: number }; einstellungen: { ton: boolean; haptik: boolean; ruhig: boolean };
}
export const START: Stand = { v: 1, begruesst: false, groschen: 0, stufen: {}, deko: [], wackler: [], zaehler: { rechnungen: 0, gerettet: 0, mixe: 0 }, erfolge: {}, erfolgeNeu: [], mythen: {}, missionen: [], angefangen: null, ki: { tag: '', anzahl: 0 }, einstellungen: { ton: true, haptik: true, ruhig: false } };

export type Aktion =
  | { t: 'geladen'; stand: Stand } | { t: 'begruesst' } | { t: 'geschafft'; lektion: string; modus: Modus }
  | { t: 'mix' } | { t: 'antwort'; frage: string; richtig: boolean; rechnung: boolean } | { t: 'angefangen'; stelle: Angefangen | null }
  | { t: 'mythos'; id: string; antwort: boolean } | { t: 'mission'; lektion: string } | { t: 'erfolgeGesehen' }
  | { t: 'deko'; id: string } | { t: 'ki' } | { t: 'einstellung'; name: keyof Stand['einstellungen'] } | { t: 'neustart' };

export const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Was bringt dieser Abschluss? Eine Stufe kann nur steigen, nie fallen. */
export function belohnung(s: Stand, lektion: string, modus: Modus) {
  const g = gebaeudeZuLektion(lektion);
  const alt = g ? (s.stufen[g.id] ?? 0) : 0;
  const neu = Math.max(alt, STUFE[modus] === alt + 1 ? alt + 1 : alt);
  return { gebaeude: g, alt, neu, groschen: neu > alt ? LOHN[modus] : LOHN_UEBEN };
}

/** Reine Funktion: alter Stand plus Aktion ergibt neuen Stand. Verdiente Abzeichen kommen automatisch dazu. */
export function weiter(s: Stand, a: Aktion): Stand {
  const n = schritt(s, a);
  if (n === s || a.t === 'neustart') return n;
  const neu = neueErfolge(n);
  if (!neu.length) return n;
  // Beim Laden alter Spielstände werden Abzeichen still nachgetragen.
  return { ...n, erfolge: { ...n.erfolge, ...Object.fromEntries(neu.map((e) => [e, heute()])) }, erfolgeNeu: a.t === 'geladen' ? n.erfolgeNeu : [...n.erfolgeNeu, ...neu] };
}
function schritt(s: Stand, a: Aktion): Stand {
  switch (a.t) {
    case 'geladen': return a.stand;
    case 'begruesst': return { ...s, begruesst: true };
    case 'geschafft': {
      const b = belohnung(s, a.lektion, a.modus);
      return { ...s, angefangen: s.angefangen?.lektion === a.lektion ? null : s.angefangen, groschen: s.groschen + b.groschen, stufen: b.gebaeude ? { ...s.stufen, [b.gebaeude.id]: b.neu } : s.stufen };
    }
    case 'mix': return { ...s, groschen: s.groschen + LOHN_MIX, zaehler: { ...s.zaehler, mixe: s.zaehler.mixe + 1 } };
    case 'antwort': {
      const wackelte = s.wackler.includes(a.frage);
      const zaehler = !a.richtig ? s.zaehler : { ...s.zaehler, rechnungen: s.zaehler.rechnungen + (a.rechnung ? 1 : 0), gerettet: s.zaehler.gerettet + (wackelte ? 1 : 0) };
      return { ...s, zaehler, wackler: a.richtig ? (wackelte ? s.wackler.filter((x) => x !== a.frage) : s.wackler) : wackelte ? s.wackler : [...s.wackler, a.frage] };
    }
    case 'angefangen': return { ...s, angefangen: a.stelle };
    case 'mythos': return a.id in s.mythen || !MYTHEN.some((m) => m.id === a.id) ? s : { ...s, mythen: { ...s.mythen, [a.id]: a.antwort }, groschen: s.groschen + LOHN_MYTHOS };
    case 'mission': return { ...s, missionen: s.missionen.includes(a.lektion) ? s.missionen.filter((x) => x !== a.lektion) : [...s.missionen, a.lektion] };
    case 'erfolgeGesehen': return s.erfolgeNeu.length ? { ...s, erfolgeNeu: [] } : s;
    case 'deko': {
      const d = DEKO.find((x) => x.id === a.id);
      if (!d || (d.pro && !PRO_OFFEN) || s.deko.includes(a.id) || s.groschen < d.preis) return s;
      return { ...s, groschen: s.groschen - d.preis, deko: [...s.deko, a.id] };
    }
    case 'ki': return { ...s, ki: s.ki.tag === heute() ? { ...s.ki, anzahl: s.ki.anzahl + 1 } : { tag: heute(), anzahl: 1 } };
    case 'einstellung': return { ...s, einstellungen: { ...s.einstellungen, [a.name]: !s.einstellungen[a.name] } };
    case 'neustart': return { ...START, einstellungen: s.einstellungen };
  }
}

/** Ergänzt gespeicherte Stände um Felder, die es beim Speichern noch nicht gab. */
export const ergaenzt = (d: Partial<Stand>): Stand => ({ ...START, ...d, zaehler: { ...START.zaehler, ...d.zaehler }, einstellungen: { ...START.einstellungen, ...d.einstellungen } });
export const LOHN_FEST = { mix: LOHN_MIX, mythos: LOHN_MYTHOS };
/** Je mehr du kannst, desto mehr Leute ziehen in deine Stadt. */
export const einwohner = (s: Pick<Stand, 'stufen'>) => Object.values(s.stufen).reduce((n, x) => n + ([0, 14, 32, 60][x] ?? 0), 0);
export const kiUebrig = (s: Stand) => Math.max(0, KI_FRAGEN_FREI - (s.ki.tag === heute() ? s.ki.anzahl : 0));
