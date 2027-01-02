/** Einzige Verbindung zum Server. Die App liest und schreibt nur über diese Funktionen. */
import * as Apple from 'expo-apple-authentication';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import { KONTEN_AN, SERVER, type Kontopflicht } from '@/config/konto';
import type { Ereignis, Stand } from '@/state/regeln';
import { deute, KontoFehler } from './fehler';
import type { AvatarBau, Bahnhof, Geschenk, MeinKonto, Meldegrund, Meldung, Profil, Quiz, Reaktion, Sicht } from './typen';

export { alsFehler, KontoFehler } from './fehler';
export const supabase = KONTEN_AN ? createClient(SERVER.url, SERVER.schluessel, {
  auth: { storage: AsyncStorage, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, flowType: 'pkce' },
}) : null;
if (supabase && Platform.OS !== 'web') AppState.addEventListener('change', (s) => { if (s === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh(); });

const da = () => { if (!supabase) throw new KontoFehler('unbekannt'); return supabase; };
async function ruf<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error, status } = await da().rpc(name, args).abortSignal(AbortSignal.timeout?.(20000) ?? new AbortController().signal);
  if (error) throw deute(error, status);
  return data as T;
}

/** Jeder Code gilt nur einmal. Klappt danach das Passwort nicht, merken wir uns den geprüften Code, damit niemand einen neuen braucht. */
let geprueft = '';
async function pruefeCode(email: string, token: string, type: 'email' | 'recovery') { const dieser = `${type} ${email} ${token}`; if (geprueft === dieser) return; const { error } = await da().auth.verifyOtp({ email, token, type }); if (error) throw deute(error); geprueft = dieser; }
async function setzePasswort(password: string) { const { error } = await da().auth.updateUser({ password }); if (error) throw deute(error); }
export interface Schalter { kontopflicht: Kontopflicht; /** Neue Gebäude am Tag, 0 ohne Grenze. */ neue_am_tag: number; anmeldung: { apple: boolean; google: boolean } }
export const server = {
  schalter: async () => {
    const { data, error, status } = await da().from('app_config').select('key, value');
    if (error) throw deute(error, status);
    return Object.fromEntries((data as { key: string; value: unknown }[]).map((x) => [x.key, x.value])) as Partial<Schalter>;
  },
  // Anmelden
  registrieren: async (email: string, password: string) => {
    const { data, error } = await da().auth.signUp({ email, password });
    if (error) throw deute(error);
    // Gibt es die Adresse schon, antwortet Supabase ohne Fehler, schickt aber keine Mail.
    if (data.user && !data.user.identities?.length) throw new KontoFehler('schon_da');
  },
  nochmalSchicken: async (email: string) => { const { error } = await da().auth.resend({ type: 'signup', email }); if (error) throw deute(error); },
  /** Setzt das Passwort nach dem Code noch einmal. Sonst gälte das einer fremden Person, die sich vorher mit dieser Adresse versucht hat. */
  bestaetigen: async (email: string, token: string, passwort: string) => { await pruefeCode(email, token, 'email'); await setzePasswort(passwort).catch((e) => { if ((e as KontoFehler).art !== 'passwort_gleich') throw e; }); },
  anmelden: async (email: string, password: string) => { const { error } = await da().auth.signInWithPassword({ email, password }); if (error) throw deute(error); },
  passwortVergessen: async (email: string) => { const { error } = await da().auth.resetPasswordForEmail(email); if (error) throw deute(error); },
  passwortNeu: async (email: string, token: string, passwort: string) => { await pruefeCode(email, token, 'recovery'); await setzePasswort(passwort).catch((e) => { if ((e as KontoFehler).art !== 'passwort_gleich') throw e; }); },
  /** Die Adresse des angemeldeten Kontos. Sie steht nur auf diesem Gerät. */
  meineMail: async () => (await da().auth.getSession()).data.session?.user.email ?? '',
  mitApple: async () => {
    const a = await Apple.signInAsync({ requestedScopes: [Apple.AppleAuthenticationScope.EMAIL] }).catch(() => { throw new KontoFehler('abgebrochen'); });
    if (!a.identityToken) throw new KontoFehler('unbekannt');
    const { error } = await da().auth.signInWithIdToken({ provider: 'apple', token: a.identityToken });
    if (error) throw deute(error);
  },
  mitGoogle: async () => {
    const redirectTo = Linking.createURL('/konto');
    const { data, error } = await da().auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true, scopes: 'email' } });
    if (error) throw deute(error);
    const r = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
    const code = r.type === 'success' ? new URL(r.url).searchParams.get('code') : null;
    if (!code) throw new KontoFehler('abgebrochen');
    const { error: e } = await da().auth.exchangeCodeForSession(code);
    if (e) throw deute(e);
  },
  abmelden: () => da().auth.signOut({ scope: 'local' }),
  // Eigenes Konto
  meinStand: () => ruf<MeinKonto | null>('mein_stand'),
  namePruefen: (name: string) => ruf<'frei' | 'vergeben' | 'gesperrt' | 'form'>('name_pruefen', { name }),
  anlegen: (x: { name: string; avatar: AvatarBau; oeffentlich: boolean; aktivitaet: boolean; mindestens_16: boolean; regeln: string }) => ruf<MeinKonto>('konto_anlegen', x),
  profilAendern: (avatar: AvatarBau, angeheftet: string[]) => ruf<MeinKonto>('profil_aendern', { avatar, angeheftet }),
  zubehoer: (teile: string[]) => ruf<MeinKonto>('zubehoer_anlegen', { teile }),
  bahnhofEinrichten: (teile: string[]) => ruf<MeinKonto>('bahnhof_einrichten', { teile }),
  /** Geht nur, wenn wir den Namen nach einer Meldung zurückgesetzt haben. */
  nameAendern: (name: string) => ruf<MeinKonto>('nutzername_aendern', { name }),
  sichtbarkeit: (oeffentlich: boolean, s: MeinKonto['sicht']) => ruf<MeinKonto>('sichtbarkeit_aendern', { oeffentlich, ...s } satisfies Record<string, boolean | Sicht>),
  daten: () => ruf<Record<string, unknown>>('meine_daten'),
  loeschen: () => ruf<null>('konto_loeschen'),
  // Lernen
  abgleichen: (ereignisse: Ereignis[]) => ruf<{ stand: MeinKonto; spaeter: string[] }>('abgleichen', { ereignisse }),
  uebernehmen: (s: Stand) => ruf<MeinKonto>('uebernehmen', { geraet: { stufen: s.stufen, deko: s.deko, frei: s.frei, bahnhof: s.bahnhof, mythen: Object.keys(s.mythen), ereignisse: Object.keys(s.ereignisse), erfolge: Object.keys(s.erfolge), groschen: s.groschen, rechnungen: s.zaehler.rechnungen, gerettet: s.zaehler.gerettet, schritte: Math.max(s.missionen.length, s.schritte), flamme: { reihe: s.flamme.reihe, rekord: s.flamme.rekord, tage: s.flamme.tage, letzter: s.flamme.letzter } } }),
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
  schenken: (wem: string, was: Geschenk | null) => ruf<null>('schenken', { wem, was }),
  geschenkEntfernen: (von: string) => ruf<null>('geschenk_entfernen', { von }),
  quizListe: () => ruf<Quiz[]>('quiz_liste'),
  quizStarten: (mit: string) => ruf<Quiz>('quiz_starten', { mit }),
  quizAntworten: (quiz: string, antworten: number[]) => ruf<Quiz>('quiz_antworten', { quiz, antworten }),
  quizGesehen: (quiz: string) => ruf<null>('quiz_gesehen', { quiz }),
  quizBeenden: (quiz: string) => ruf<null>('quiz_beenden', { quiz }),
  // Zweiter Faktor, nur für die Bearbeitung von Meldungen
  faktor: async (): Promise<{ id: string; neu?: { uri: string; geheim: string } } | null> => {
    const mfa = da().auth.mfa, { data: stufe } = await mfa.getAuthenticatorAssuranceLevel();
    if (stufe?.currentLevel === 'aal2') return null;
    const { data, error } = await mfa.listFactors();
    if (error) throw deute(error);
    if (data.totp[0]) return { id: data.totp[0].id };
    for (const f of data.all) if (f.status === 'unverified') await mfa.unenroll({ factorId: f.id });
    const { data: f, error: e } = await mfa.enroll({ factorType: 'totp' });
    if (e) throw deute(e);
    return { id: f.id, neu: { uri: f.totp.uri, geheim: f.totp.secret } };
  },
  faktorPruefen: async (factorId: string, code: string) => { const { error } = await da().auth.mfa.challengeAndVerify({ factorId, code }); if (error) throw new KontoFehler('code_falsch'); },
  // Meldungen bearbeiten
  meldungen: () => ruf<Meldung[]>('admin_meldungen'),
  entscheiden: (meldung: number, wie: 'abgelehnt' | 'name_zurueckgesetzt' | 'gesperrt') => ruf<null>('admin_entscheiden', { meldung, wie }),
};
