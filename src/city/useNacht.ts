import { useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { bisWechsel, istNacht } from './zeit';

/** So lange bleibt die Vorschau, wenn man auf Sonne oder Mond tippt. */
const VORSCHAU = 12000;
let nacht = istNacht(new Date()), andersrum = false, uhr: ReturnType<typeof setTimeout> | undefined, zurueck: ReturnType<typeof setTimeout> | undefined;
const hoerer = new Set<() => void>();
const melde = () => hoerer.forEach((f) => f());

function stelle() {
  clearTimeout(uhr);
  const jetzt = new Date(), neu = istNacht(jetzt);
  if (neu !== nacht) { nacht = neu; andersrum = false; clearTimeout(zurueck); melde(); }
  if (hoerer.size) uhr = setTimeout(stelle, bisWechsel(jetzt) + 200);
}
let app: { remove: () => void } | undefined;
function hoere(f: () => void) {
  hoerer.add(f);
  if (hoerer.size === 1) { app = AppState.addEventListener('change', (s) => { if (s === 'active') stelle(); }); stelle(); }
  return () => { hoerer.delete(f); if (!hoerer.size) { clearTimeout(uhr); app?.remove(); } };
}
/** Ist es in der Stadt gerade Nacht? Wechselt von selbst, auch wenn die App offen bleibt oder aus dem Hintergrund kommt. */
export const useNacht = () => useSyncExternalStore(hoere, () => nacht !== andersrum, () => false);
/** Kurz sehen, wie die Stadt zur anderen Tageszeit aussieht. Danach gilt wieder die Uhr. */
export function schauAndersrum() {
  andersrum = !andersrum; clearTimeout(zurueck);
  if (andersrum) zurueck = setTimeout(() => { andersrum = false; melde(); }, VORSCHAU);
  melde();
}
