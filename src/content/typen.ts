/** Formate der Inhaltsdateien. Beschreibung für Autorinnen und Autoren: docs/INHALTE.md */
export type Mimik = 'neutral' | 'froh' | 'frech' | 'denkt';
export type Farbname = 'gruen' | 'blau' | 'gelb' | 'koralle' | 'rosa';

export type Bild =
  | { art: 'konto'; betrag: string; von: string }
  | { art: 'balken'; teile: { name: string; betrag: number; text: string; farbe: Farbname }[] }
  | { art: 'abrechnung'; hell: string[] }
  | { art: 'haelften'; links: string; rechts: string }
  | { art: 'zahl'; wert: string; text: string; farbe: Farbname }
  | { art: 'liste'; zeilen: [string, string][]; hell: string[] }
  | { art: 'kette'; teile: string[] }
  | { art: 'linie'; von: string; bis: string; linien: { name: string; farbe: Farbname; punkte: number[] }[] };

export interface Karte { titel: string; text: string; bild?: Bild; figur?: Mimik; beispiel?: boolean }

interface FrageBasis { id: string; frage: string; bild?: Bild; beispiel?: boolean }
export interface AuswahlFrage extends FrageBasis { art: 'auswahl'; antworten: { text: string; richtig?: boolean; warum: string }[] }
export interface ZuordnenFrage extends FrageBasis { art: 'zuordnen'; paare: [string, string][]; warum: string }
export interface SortierenFrage extends FrageBasis { art: 'sortieren'; reihenfolge: string[]; warum: string }
export interface LueckeFrage extends FrageBasis { art: 'luecke'; satz: string; woerter: string[]; richtig: string; warum: string }
export type EinzelFrage = AuswahlFrage | ZuordnenFrage | SortierenFrage | LueckeFrage;
/** Jede Frage bringt eine zweite Form mit. Sie kommt am Ende dran, wenn die erste nicht saß. */
export type Frage = EinzelFrage & { nochmal: EinzelFrage };

export interface Lektion {
  id: string; titel: string; minuten: number; stand: string; werte: string[]; beispiel?: string; gelernt: string[]; begriffe?: { name: string; text: string }[]; /** Freiwilliger Schritt im echten Leben, dauert wenige Minuten. */ mission?: string;
  beispielrechnung?: { brutto: number; kv: number; pv: number; rv: number; av: number; abzuege: number; netto: number };
  einstieg: Karte[]; erklaerung: Karte[]; fragen: Frage[]; wiederholung: Frage[]; profi: Frage[];
}
/** Zum Nachschlagen in genau dieser Situation. */
export interface Spickzettel { lektion: string; wann: string; punkte: string[] }
export interface Wert { id: string; name: string; gesamt: number; arbeitnehmer?: number; einheit: string; gueltig: string; quelle: string; url: string; status: string; notiz: string }
export interface Gebaeude { id: string; name: string; thema: string; platz: [number, number]; hoehe: number; form: 'haus' | 'laden' | 'rund' | 'giebel' | 'saeulen' | 'stufen'; farbe: Farbname; lektion?: string }
export interface Viertel { id: string; name: string; thema: string; pro: boolean; gebaeude: Gebaeude[] }
export interface Deko { id: string; name: string; art: 'baum' | 'laterne' | 'hund' | 'platz' | 'brunnen' | 'bank' | 'beet' | 'ballon' | 'denkmal'
  | 'katze' | 'fahrraeder' | 'wagen' | 'markt' | 'cafe' | 'spielplatz' | 'sportplatz' | 'teich' | 'windrad' | 'riesenrad' | 'buehne' | 'fahne' | 'dachgarten' | 'solar'; farbe: Farbname; preis: number; viertel: string; ort: [number, number]; pro: boolean; /** Nur für fahne, dachgarten, solar: Kennung des Gebäudes. */ haus?: string }
/** Jemand aus der Stadt mit einer Geschichte in drei Kapiteln. haut und haar sind Farben. */
export interface Bewohner { id: string; name: string; text: string; haut: string; haar: string; frisur: 'kurz' | 'lang' | 'locken' | 'dutt' | 'zopf' | 'bob' | 'bart' | 'glatze'; kleid: Farbname; kapitel: Kapitel[] }
export interface Kapitel { haus: string; titel: string; text: string; frage: string; antworten: { text: string; richtig?: boolean; warum: string }[]; ende: string }
/** Etwas zum Anziehen für Groschen. */
export type Platz = 'kopf' | 'augen' | 'ohren' | 'hals';
export interface Outfit { id: string; name: string; preis: number; /** Besonderes kostet Scheine statt Groschen. */ scheine?: number; /** Je Platz trägt Groschen höchstens ein Teil. */ platz: Platz; /** Bereich im Shop. */ art: 'kleidung' | 'accessoire' }
/** Lässt alle Wahrzeichen eines Viertels leuchten, Tag und Nacht. Kostet Scheine. */
export interface Leuchten { id: string; name: string; viertel: string; scheine: number }
/** Etwas Seltenes für den Himmel über der ganzen Stadt. */
export interface Selten { id: string; name: string; text: string; preis: number }
/** Der eigene Bahnhof. */
export interface BahnhofStufe { id: string; name: string; scheine: number; /** So viele Gebäude müssen stehen. */ gebaeude: number; text: string }
export interface BahnhofTeil { id: string; name: string; gruppe: 'platz' | 'dach' | 'zug' | 'stil'; /** In Groschen. */ preis: number; /** Besonderes kostet Scheine statt Groschen. */ scheine?: number; ab: number; /** Farbe, bei Stil und besonderen Zügen der Name der Zeichnung. */ farbe?: string }
export interface Mythos { id: string; satz: string; wahr: boolean; warum: string }
export interface DemoAntwort { antwort: string; beispiel: string }
export interface FragenDatei {
  lektion: string; vorschlaege: string[];
  antworten: (DemoAntwort & { id: string; frage: string; stichworte: string[] })[];
}
export interface BeratungsDatei { beratung: Record<'anlage' | 'steuer' | 'recht' | 'anbieter', DemoAntwort>; unbekannt: DemoAntwort }
/** Eine erfundene Nachricht, die Groschen Gebäude für Gebäude erklärt. pfeil: Steigt oder sinkt dort etwas? */
export interface Ereignis { id: string; titel: string; text: string; farbe: Farbname; stationen: { haus: string; pfeil?: 'hoch' | 'runter'; titel: string; text: string }[]; merke: string; frage: AuswahlFrage }
