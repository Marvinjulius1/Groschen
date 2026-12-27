/** Name und Marke an einer Stelle. Für eine Umbenennung hier und in app.json ändern. */
export const MARKE = {
  name: 'Groschen',
  slogan: 'Hier fällt der Groschen.',
  figur: 'Groschen',
  waehrung: 'Groschen',
  pro: 'Groschen Pro',
} as const;

/**
 * Solange es keine Zahlung gibt, sind die Pro-Viertel zum Testen offen und als Pro gekennzeichnet.
 * Auf false stellen, sobald Pro wirklich verkauft wird.
 */
export const PRO_OFFEN: boolean = true;
