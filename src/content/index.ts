import bahnhofDatei from './bahnhof.json';
import beratungDatei from './beratung.json';
import besonderesDatei from './besonderes.json';
import bewohnerDatei from './bewohner.json';
import dekoDatei from './deko.json';
import ereignisDatei from './ereignisse.json';
import mythenDatei from './mythen.json';
import zettelDatei from './spickzettel.json';
import stadtDatei from './stadt.json';
import werteDatei from './werte.json';
import type { BahnhofStufe, BahnhofTeil, BeratungsDatei, Bewohner, Deko, Ereignis, FragenDatei, Gebaeude, Lektion, Mythos, Outfit, Leuchten, Selten, Spickzettel, Viertel, Wert } from './typen';

/** Neue JSON-Dateien in diesen Ordnern werden automatisch gefunden. Kein Code nötig. */
const lektionsOrdner = require.context('./lektionen', false, /\.json$/);
const fragenOrdner = require.context('./fragen', false, /\.json$/);

const laden = <T,>(ordner: { keys(): string[]; (id: string): unknown }): T[] =>
  ordner.keys().map((k) => {
    const m = ordner(k) as T & { default?: T };
    // Geschütztes Leerzeichen, damit Betrag und Euro-Zeichen nie getrennt umbrechen.
    return JSON.parse(JSON.stringify(m.default ?? m).replace(/(\d|X) (€|%)/g, '$1\u00a0$2')) as T;
  });

export const LEKTIONEN = laden<Lektion>(lektionsOrdner);
const FRAGEN = laden<FragenDatei>(fragenOrdner);
export const VIERTEL = stadtDatei.viertel as unknown as Viertel[];
export const DEKO = dekoDatei.deko as unknown as Deko[];
/** Outfits und Seltenes gehören zu keinem Viertel. Gekauft werden sie wie Deko. */
export const OUTFITS = besonderesDatei.outfits as Outfit[];
export const LEUCHTEN = besonderesDatei.leuchten as Leuchten[];
export const SELTENES = besonderesDatei.selten as Selten[];
export const BAHNHOF_STUFEN = bahnhofDatei.stufen as BahnhofStufe[];
export const BAHNHOF_TEILE = bahnhofDatei.teile as BahnhofTeil[];
export const BEWOHNER = JSON.parse(JSON.stringify(bewohnerDatei.leute).replace(/(\d) (€|%)/g, '$1\u00a0$2')) as Bewohner[];
export const MYTHEN = mythenDatei.mythen as Mythos[];
/** Stadtereignisse: Groschen erklärt an den Gebäuden, was eine Nachricht bedeutet. */
export const EREIGNISSE = JSON.parse(JSON.stringify(ereignisDatei.ereignisse).replace(/(\d) (€|%)/g, '$1\u00a0$2')) as Ereignis[];
export const WERTE = werteDatei.werte as Wert[];
export const WERTE_ABGERUFEN = werteDatei.abgerufen;

/** Alle Begriffe aus den Lektionen, alphabetisch und ohne Doppelte. */
export const LEXIKON = LEKTIONEN.flatMap((l) => (l.begriffe ?? []).map((b) => ({ ...b, lektion: l.id })))
  .filter((b, i, alle) => alle.findIndex((x) => x.name === b.name) === i).sort((a, b) => a.name.localeCompare(b.name, 'de'));

/** Kurz zum Nachschlagen, je Lektion einer. */
export const spickzettel = (id?: string) => (zettelDatei.zettel as Spickzettel[]).find((z) => z.lektion === id);
export const lektion = (id?: string) => LEKTIONEN.find((l) => l.id === id);
export const fragenZu = (id?: string) => FRAGEN.find((f) => f.lektion === id) ?? FRAGEN[0];
export const ALLE_ANTWORTEN = FRAGEN.flatMap((f) => f.antworten);
export const BERATUNG = beratungDatei as BeratungsDatei;
export const GEBAEUDE: (Gebaeude & { viertel: Viertel })[] = VIERTEL.flatMap((v) => v.gebaeude.map((g) => ({ ...g, viertel: v })));
export const gebaeude = (id?: string) => GEBAEUDE.find((g) => g.id === id);
export const gebaeudeZuLektion = (id: string) => GEBAEUDE.find((g) => g.lektion === id);
/** Gebäude, deren Lektion es wirklich schon gibt, in Lernreihenfolge. */
export const SPIELBAR = GEBAEUDE.filter((g) => lektion(g.lektion));
