/** Einzige Verbindung zum Server. Die App liest und schreibt nur über diese Funktionen. */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { KONTEN_AN, SERVER, type Kontopflicht } from '@/config/konto';
import type { Ereignis, Stand } from '@/state/regeln';
import type { AvatarBau, Bahnhof, MeinKonto, Meldegrund, Meldung, Profil, Reaktion, Sicht } from './typen';

export const supabase = KONTEN_AN ? createClient(SERVER.url, SERVER.schluessel, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
}) : null;
if (supabase && Platform.OS !== 'web') AppState.addEventListener('change', (s) => { if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh(); });

const TEXTE: Record<string, string> = {
  zu_schnell: 'Das war gerade etwas viel auf einmal. Versuch es später noch mal.',
  name_vergeben: 'Der Name ist schon weg.', name_gesperrt: 'Der Name geht leider nicht.', name_form: 'Bitte nur Buchstaben und Zahlen.',
  zu_jung: 'Groschen-Konten gibt es ab 16.', nicht_gefunden: 'Diese Person haben wir nicht gefunden.', spaeter_wieder: 'Gerade nicht. Vielleicht ein anderes Mal.',
  ziel_laeuft: 'Du baust schon einen Park. Erst fertig bauen, dann der nächste.', gesperrt: 'Dein Konto ist für Freunde gesperrt. Lernen geht weiter.',
  zweiter_faktor: 'Bitte bestätige den zweiten Faktor.', verboten: 'Hier darfst du nicht rein.', kein_profil: 'Dein Profil ist noch nicht fertig.',
  code_falsch: 'Der Code stimmt nicht oder ist abgelaufen.', email: 'Diese E-Mail-Adresse sieht nicht richtig aus.', nicht_angemeldet: 'Bitte melde dich neu an.',
  offline: 'Keine Verbindung. Deine Stadt ist sicher.', unbekannt: 'Das hat nicht geklappt. Deine Stadt ist sicher.',
};
export class KontoFehler extends Error {
  readonly text: string;
  constructor(readonly art: string) { super(art); this.text = TEXTE[art] ?? TEXTE.unbekannt; }
}
export const alsFehler = (e: unknown) => (e instanceof KontoFehler ? e : new KontoFehler('unbekannt'));

type Roh = { message?: string; status?: number; code?: string; name?: string };
function deute(e: Roh, status?: number): KontoFehler {
  const m = e.message ?? '';
  if (m in TEXTE) return new KontoFehler(m);
  if (e.code === 'PGRST301' || e.code === 'PGRST303' || status === 401) return new KontoFehler('nicht_angemeldet');
  if (/fetch|network|timeout|abort/i.test(m) || e.name === 'AuthRetryableFetchError' || status === 0) return new KontoFehler('offline');
  if (e.status === 429 || /rate_limit/.test(e.code ?? '')) return new KontoFehler('zu_schnell');
  if (e.code === 'otp_expired') return new KontoFehler('code_falsch');
  if (/email_address_invalid|validation_failed/.test(e.code ?? '')) return new KontoFehler('email');
  return new KontoFehler('unbekannt');
}
const da = () => { if (!supabase) throw new KontoFehler('unbekannt'); return supabase; };
async function ruf<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error, status } = await da().rpc(name, args).abortSignal(AbortSignal.timeout?.(20000) ?? new AbortController().signal);
  if (error) throw deute(error, status);
  return data as T;
}

export interface Schalter { kontopflicht: Kontopflicht; anmeldung: { apple: boolean; google: boolean } }
export const server = {
  schalter: async () => {
    const { data, error, status } = await da().from('app_config').select('key, value');
    if (error) throw deute(error, status);
    return Object.fromEntries((data as { key: string; value: unknown }[]).map((x) => [x.key, x.value])) as Partial<Schalter>;
  },
  // Anmelden
  codeSchicken: async (email: string) => { const { error } = await da().auth.signInWithOtp({ email }); if (error) throw deute(error); },
  codePruefen: async (email: string, token: string) => { const { error } = await da().auth.verifyOtp({ email, token, type: 'email' }); if (error) throw deute(error); },
  abmelden: () => da().auth.signOut({ scope: 'local' }),
  // Eigenes Konto
  meinStand: () => ruf<MeinKonto | null>('mein_stand'),
  namePruefen: (name: string) => ruf<'frei' | 'vergeben' | 'gesperrt' | 'form'>('name_pruefen', { name }),
  anlegen: (x: { name: string; anzeige: string; avatar: AvatarBau; oeffentlich: boolean; aktivitaet: boolean; mindestens_16: boolean; regeln: string }) => ruf<MeinKonto>('konto_anlegen', x),
  profilAendern: (anzeige: string, avatar: AvatarBau, angeheftet: string[]) => ruf<MeinKonto>('profil_aendern', { anzeige, avatar, angeheftet }),
  nameAendern: (name: string) => ruf<MeinKonto>('nutzername_aendern', { name }),
  sichtbarkeit: (oeffentlich: boolean, s: MeinKonto['sicht']) => ruf<MeinKonto>('sichtbarkeit_aendern', { oeffentlich, ...s } satisfies Record<string, boolean | Sicht>),
  daten: () => ruf<Record<string, unknown>>('meine_daten'),
  loeschen: () => ruf<null>('konto_loeschen'),
  // Lernen
  abgleichen: (ereignisse: Ereignis[]) => ruf<{ stand: MeinKonto; spaeter: string[] }>('abgleichen', { ereignisse }),
  uebernehmen: (s: Stand) => ruf<MeinKonto>('uebernehmen', { geraet: { stufen: s.stufen, deko: s.deko, mythen: Object.keys(s.mythen), groschen: s.groschen, rechnungen: s.zaehler.rechnungen, gerettet: s.zaehler.gerettet, schritte: s.missionen.length } }),
  // Freunde
  profil: (name: string) => ruf<Profil | null>('profil', { name }),
  bahnhof: () => ruf<Bahnhof>('bahnhof'),
  folgen: (wem: string) => ruf<'angefragt' | 'bestaetigt'>('folgen', { wem }),
  antworten: (wer: string, ja: boolean) => ruf<null>('anfrage_beantworten', { wer, ja }),
  entfolgen: (wem: string) => ruf<null>('entfolgen', { wem }),
  followerEntfernen: (wer: string) => ruf<null>('follower_entfernen', { wer }),
  blockieren: (wen: string) => ruf<null>('blockieren', { wen }),
  entblocken: (wen: string) => ruf<null>('entblocken', { wen }),
  melden: (wen: string, grund: Meldegrund) => ruf<null>('melden', { wen, grund }),
  reagieren: (auf: number, wie: Reaktion | null) => ruf<null>('reagieren', { auf, wie }),
  zielStarten: (mit: string[]) => ruf<string>('ziel_starten', { mit }),
  zielAntworten: (ziel: string, ja: boolean) => ruf<null>('ziel_antworten', { ziel, ja }),
  // Meldungen bearbeiten
  meldungen: () => ruf<Meldung[]>('admin_meldungen'),
  entscheiden: (meldung: number, wie: 'abgelehnt' | 'name_zurueckgesetzt' | 'gesperrt') => ruf<null>('admin_entscheiden', { meldung, wie }),
};
