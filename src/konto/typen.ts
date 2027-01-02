import type { Farbname } from '@/content/typen';
import type { ServerStand } from '@/state/regeln';

export const GESICHTER = ['neutral', 'froh', 'frech', 'denkt', 'zwinkert'] as const;
export const HUETE = ['ohne', 'kappe', 'muetze', 'kopfhoerer', 'blume', 'brille', 'helm'] as const;
export const FARBEN: readonly Farbname[] = ['gelb', 'gruen', 'blau', 'koralle', 'rosa'];
export interface AvatarBau { farbe: Farbname; gesicht: (typeof GESICHTER)[number]; hut: (typeof HUETE)[number]; grund: Farbname; /** Gekauftes Zubehör, das der Server geprüft hat. */ zubehoer?: string[] }
/** Zum Anfang gibt es von allem drei. Alles Besondere verdient man sich. Ältere Avatare behalten, was sie haben. */
export const ANFANG = { hut: ['ohne', 'kappe', 'blume'], gesicht: ['neutral', 'froh', 'zwinkert'], farbe: ['gelb', 'gruen', 'blau'], grund: ['blau', 'koralle', 'gruen'] } as const satisfies { [K in 'hut' | 'gesicht' | 'farbe' | 'grund']: readonly AvatarBau[K][] };
export type Sicht = 'alle' | 'follower' | 'niemand';
export type Beziehung = 'keine' | 'angefragt' | 'bestaetigt';
export type Reaktion = 'stark' | 'glueckwunsch' | 'schoene_stadt';
/** Die feste Auswahl an Geschenken. Dieselbe Liste steht auf dem Server. */
export type Geschenk = 'blumen' | 'laterne' | 'ballon' | 'torte' | 'windrad' | 'baeumchen';
export type Meldegrund = 'name' | 'belaestigung' | 'gibt_sich_aus' | 'zu_jung' | 'anderes';

/** Andere Menschen, so weit man sie sehen darf. */
export interface Karte { id: string; username: string; avatar: AvatarBau; /** Nur wenn man die Stadt sehen darf. */ bahnhof?: { stufe: number; teile: string[]; /** Die neuesten sechs, ohne Namen. */ geschenke?: Geschenk[] } }
export interface MeinKonto extends ServerStand {
  username: string; avatar: AvatarBau; oeffentlich: boolean; angeheftet: string[]; gesperrt: boolean; admin: boolean;
  sicht: { stadt: Sicht; erfolge: Sicht; aktivitaet: Sicht }; follower: number; gefolgt: number; anfragen: number; /** Quizze, die auf einen warten. */ quiz?: number; geschenke?: Geschenk[];
}
/** Fehlende Felder heißen: nicht freigegeben. */
export interface Profil extends Karte {
  privat: boolean; ich: boolean; beziehung: Beziehung; folgt_mir: Beziehung; mein_geschenk?: Geschenk | null;
  follower?: number; gefolgt?: number; stufen?: Record<string, number>; deko?: string[]; erfolge?: string[]; angeheftet?: string[];
}
/** Quiz zu zweit aus der eigenen Sicht. andere fehlt, bis beide fertig sind. */
export interface Quiz { id: string; mit: Karte; fragen: string[]; am: string; von_mir: boolean; meine: number[] | null; andere: number[] | null; andere_fertig: boolean; lohn: number; gesehen: boolean }
type Was = { art: 'gebaut' | 'fertig' | 'erfolg'; ref: string };
export type Neuigkeit = Was & { id: number; von: Karte; am: string; meine: Reaktion | null };
export interface Bahnhof {
  anfragen: Karte[]; ich_folge: (Karte & { status: Beziehung })[]; follower: Karte[]; blockiert: Karte[];
  geschenke?: { von: Karte; was: Geschenk }[];
  neuigkeiten: Neuigkeit[]; reaktionen: (Was & { von: Karte; wie: Reaktion })[];
}
export interface Meldung { id: number; grund: Meldegrund; am: string; username: string; avatar: AvatarBau; gesperrt: boolean; offen: number }
