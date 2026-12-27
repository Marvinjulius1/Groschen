/** Tag und Nacht in der Stadt. Nur die Uhr des Geräts zählt: kein Standort, kein Wetterdienst. Hat nichts mit dem Dunkelmodus zu tun. */
export const TAG_AB = 8, NACHT_AB = 18;
export const istNacht = (d: Date) => d.getHours() < TAG_AB || d.getHours() >= NACHT_AB;
/** Millisekunden bis zum nächsten Wechsel. */
export function bisWechsel(d: Date) {
  const z = new Date(d), h = d.getHours();
  z.setHours(h < TAG_AB ? TAG_AB : h < NACHT_AB ? NACHT_AB : 24 + TAG_AB, 0, 0, 0);
  return z.getTime() - d.getTime();
}
export type Jahreszeit = 'winter' | 'fruehling' | 'sommer' | 'herbst';
export const jahreszeit = (d: Date): Jahreszeit => (['winter', 'winter', 'fruehling', 'fruehling', 'fruehling', 'sommer', 'sommer', 'sommer', 'herbst', 'herbst', 'herbst', 'winter'] as const)[d.getMonth()];
