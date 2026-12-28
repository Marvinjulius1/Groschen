/** Alles rund ums Konto, was sich zentral einstellen lässt. */
export type Kontopflicht = 'nach_erster_lektion' | 'nach_erstem_viertel' | 'aus';
/**
 * Ab wann ein Konto nötig ist. Der Server kann den Wert ohne App-Update ändern:
 *   update app_config set value = '"aus"' where key = 'kontopflicht';
 * Dieser Wert gilt nur, solange die App den Server noch nie erreicht hat.
 */
export const KONTOPFLICHT: Kontopflicht = 'nach_erster_lektion';

/** Beide Werte sind öffentlich. Geheime Schlüssel gehören nie in die App. Anleitung: docs/EINRICHTEN.md */
export const SERVER = { url: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '', schluessel: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '' };
/** Ohne Server läuft die App wie bisher nur auf dem Gerät, dann gibt es auch keine Kontopflicht. */
export const KONTEN_AN = SERVER.url !== '' && SERVER.schluessel !== '';

/** Kürzeste Länge für Passwörter, dieselbe wie in supabase/config.jsonc. */
export const PASSWORT_AB = 8;
/** Stand der Nutzungsregeln. Bei Änderungen erhöhen, er wird mit der Zustimmung gespeichert. */
export const REGELN_STAND = '2026-12-28';
/** Eigene Webadresse für Einladungen, zum Beispiel 'https://groschen.app'. Leer: Der Link öffnet direkt die App. */
export const EINLADUNG_BASIS = '';
