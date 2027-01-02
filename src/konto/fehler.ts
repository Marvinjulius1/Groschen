/** Macht aus jeder Störung einen Satz, der stimmt: offline nur, wenn wirklich keine Verbindung da war. */
const TEXTE: Record<string, string> = {
  zu_schnell: 'Das war gerade etwas viel auf einmal. Versuch es später noch mal.',
  name_vergeben: 'Der Name ist schon weg.', name_gesperrt: 'Der Name geht leider nicht.', name_form: 'Bitte nur Buchstaben und Zahlen.',
  zu_jung: 'Groschen-Konten gibt es ab 16.', nicht_gefunden: 'Diese Person haben wir nicht gefunden.', spaeter_wieder: 'Gerade nicht. Vielleicht ein anderes Mal.',
  name_fest: 'Dein Nutzername steht fest.', gesperrt: 'Dein Konto ist für Freunde gesperrt. Lernen geht weiter.',
  anderes_konto: 'Auf diesem Gerät wartet noch Fortschritt aus einem anderen Konto.', wartet_noch: 'Ein Teil deines Fortschritts ist noch nicht gesichert. Versuch es gleich noch mal.', abgebrochen: 'Kein Problem, versuch es einfach noch mal.', avatar: 'Dieser Avatar geht leider nicht.', nur_oeffentlich: 'Alle geht nur bei einem öffentlichen Profil.',
  nichts_gemeinsam: 'Ihr habt noch keine Lektion gemeinsam. Sobald es eine gibt, könnt ihr loslegen.', quiz_geht_nicht: 'Mit dieser Person geht gerade kein Quiz.', ungueltig: 'Da hat etwas nicht gepasst. Öffne das Quiz bitte noch mal.',
  zweiter_faktor: 'Bitte bestätige den zweiten Faktor.', verboten: 'Hier darfst du nicht rein.', kein_profil: 'Dein Profil ist noch nicht fertig.',
  mail: 'Die Mail ging nicht raus. Das liegt an uns, nicht an dir. Versuch es später noch mal.', schon_da: 'Für diese Adresse gibt es schon ein Konto. Melde dich an.', falsch: 'E-Mail oder Passwort stimmt nicht.', unbestaetigt: 'Bestätige zuerst deine E-Mail.',
  passwort_schwach: 'Dieses Passwort ist zu leicht zu erraten. Nimm ein anderes.', passwort_gleich: 'Das ist schon dein Passwort.',
  code_falsch: 'Der Code stimmt nicht oder ist abgelaufen.', email: 'Diese E-Mail-Adresse sieht nicht richtig aus.', nicht_angemeldet: 'Bitte melde dich neu an.',
  server: 'Unser Server hat gerade ein Problem. An dir liegt es nicht, und deine Stadt ist sicher. Versuch es gleich noch mal.',
  offline: 'Keine Verbindung. Deine Stadt ist sicher.', unbekannt: 'Das hat nicht geklappt. Deine Stadt ist sicher.',
};
export class KontoFehler extends Error {
  readonly text: string;
  constructor(readonly art: string) { super(art); this.text = TEXTE[art] ?? TEXTE.unbekannt; }
}
export const alsFehler = (e: unknown) => (e instanceof KontoFehler ? e : new KontoFehler('unbekannt'));

type Roh = { message?: string; status?: number; code?: string; name?: string };
export function deute(e: Roh, status?: number): KontoFehler {
  const m = e.message ?? '';
  if (m in TEXTE) return new KontoFehler(m);
  if (/sending .*email/i.test(m)) return new KontoFehler('mail');
  if (e.code === 'invalid_credentials') return new KontoFehler('falsch');
  if (e.code === 'email_not_confirmed') return new KontoFehler('unbestaetigt');
  if (e.code === 'user_already_exists' || e.code === 'email_exists') return new KontoFehler('schon_da');
  if (e.code === 'weak_password') return new KontoFehler('passwort_schwach');
  if (e.code === 'same_password') return new KontoFehler('passwort_gleich');
  if (e.code === 'PGRST301' || e.code === 'PGRST303' || status === 401) return new KontoFehler('nicht_angemeldet');
  // Mit Statuscode hat der Server geantwortet. Dann ist es nie ein Verbindungsproblem, auch wenn in der Meldung "timeout" steht.
  const antwort = status || e.status || 0;
  if (antwort >= 500 || e.code === '57014') return new KontoFehler('server');
  if (!antwort && (status === 0 || e.name === 'AuthRetryableFetchError' || /fetch|network|timeout|abort/i.test(m))) return new KontoFehler('offline');
  if (antwort === 429 || /rate_limit/.test(e.code ?? '')) return new KontoFehler('zu_schnell');
  if (e.code === 'otp_expired') return new KontoFehler('code_falsch');
  if (/email_address_invalid|validation_failed/.test(e.code ?? '')) return new KontoFehler('email');
  return new KontoFehler('unbekannt');
}
