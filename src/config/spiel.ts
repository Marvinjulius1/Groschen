/** Stellschrauben des Spiels an einer Stelle. */
/**
 * So viele neue Gebäude kann man am Tag bauen. Wiederholen und Üben sind immer frei. 0: keine Grenze.
 * Der Server kann den Wert ohne App-Update ändern:
 *   update app_config set value = '0' where key = 'neue_am_tag';
 */
export const NEUE_AM_TAG = 3;
/** Ein weiterer Bauplatz für dieselbe Zeit. Er gilt für genau diese Lektion und verfällt nie. */
export const PREIS_PLATZ = 80;
/** Scheine je neuer Stufe: Lektion, Wiederholung, Profi. Es gibt sie nur fürs Lernen, nie für Groschen oder Geld. */
export const SCHEINE = [1, 1, 2] as const;
/** Dazu gibt es einen Schein für die erste Übungsrunde an einem Tag. */
export const SCHEIN_UEBEN = 1;
