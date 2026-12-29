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
export type Meldegrund = 'name' | 'belaestigung' | 'gibt_sich_aus' | 'zu_jung' | 'anderes';

/** Andere Menschen, so weit man sie sehen darf. Ohne Freigabe fehlt der Anzeigename. */
export interface Karte { id: string; username: string; avatar: AvatarBau; anzeige?: string }
export interface MeinKonto extends ServerStand {
  username: string; anzeige: string; avatar: AvatarBau; oeffentlich: boolean; angeheftet: string[]; gesperrt: boolean; admin: boolean;
  sicht: { stadt: Sicht; erfolge: Sicht; aktivitaet: Sicht }; follower: number; gefolgt: number; anfragen: number;
}
/** Fehlende Felder heißen: nicht freigegeben. */
export interface Profil extends Karte {
  privat: boolean; ich: boolean; beziehung: Beziehung; folgt_mir: Beziehung;
  follower?: number; gefolgt?: number; stufen?: Record<string, number>; deko?: string[]; erfolge?: string[]; angeheftet?: string[];
}
type Was = { art: 'gebaut' | 'fertig' | 'erfolg'; ref: string };
export type Neuigkeit = Was & { id: number; von: Karte; am: string; meine: Reaktion | null };
export interface Ziel { id: string; von: Karte; meins: boolean; dabei: boolean; ziel: number; geschafft: number; erreicht: boolean; leute: Karte[] }
export interface Bahnhof {
  anfragen: Karte[]; ich_folge: (Karte & { status: Beziehung })[]; follower: Karte[]; blockiert: Karte[];
  neuigkeiten: Neuigkeit[]; reaktionen: (Was & { von: Karte; wie: Reaktion })[]; ziele: Ziel[];
}
export interface Meldung { id: number; grund: Meldegrund; am: string; username: string; anzeige: string; avatar: AvatarBau; gesperrt: boolean; offen: number }
