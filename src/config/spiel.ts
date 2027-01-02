/** Stellschrauben des Spiels an einer Stelle. */
/**
 * So viele neue Gebäude kann man am Tag bauen. Wiederholen und Üben sind immer frei. 0: keine Grenze.
 * Der Server kann den Wert ohne App-Update ändern:
 *   update app_config set value = '0' where key = 'neue_am_tag';
 */
export const NEUE_AM_TAG = 3;
/** Ein weiterer Bauplatz für dieselbe Zeit. Er gilt für genau diese Lektion und verfällt nie. */
export const PREIS_PLATZ = 80;
/**
 * Scheine sind selten. Es gibt sie nur für Großes, nicht für jede Lektion.
 * Der Server rechnet genauso (intern.scheine). Wer hier etwas ändert, muss es auch dort ändern.
 */
export const SCHEINE = { /** Die ersten drei Gebäude zusammen, je Gebäude gezählt. Damit steht der Dorfbahnhof schon am ersten Tag. */ start: [0, 1, 2, 5], /** Alle Gebäude eines Viertels stehen. */ viertel: 5, /** Alle Gebäude eines Viertels sind auf Stufe 3. */ pracht: 10, abzeichen: 1, /** So viele Lerntage in einer Woche (Montag bis Sonntag), egal ob Lektion, Wiederholung, Profi-Aufgabe oder Übung ... */ tage: 5, /** ... bringen so viele Scheine. */ woche: 5 } as const;
