import { useCallback, useEffect, useRef, useState } from 'react';
import { alsFehler, type KontoFehler } from './dienst';

/** Lädt Daten beim Öffnen und auf Wunsch neu. Alte Daten bleiben stehen, solange neue unterwegs sind. */
export function useLaden<T>(hole: () => Promise<T>, schluessel = '') {
  const [z, setZ] = useState<{ daten?: T; fehler?: KontoFehler; laedt: boolean; fuer: string }>({ laedt: true, fuer: schluessel });
  const lauf = useRef(0), holen = useRef(hole);
  useEffect(() => { holen.current = hole; });
  const neu = useCallback(async () => {
    const n = ++lauf.current;
    try { const daten = await holen.current(); if (n === lauf.current) setZ({ daten, laedt: false, fuer: schluessel }); }
    catch (e) { if (n === lauf.current) setZ((x) => ({ daten: x.fuer === schluessel ? x.daten : undefined, fehler: alsFehler(e), laedt: false, fuer: schluessel })); }
  }, [schluessel]);
  useEffect(() => { const zaehler = lauf, t = setTimeout(neu, 0); return () => { clearTimeout(t); zaehler.current++; }; }, [neu]);
  const passt = z.fuer === schluessel;
  return { daten: passt ? z.daten : undefined, fehler: passt ? z.fehler : undefined, laedt: !passt || z.laedt, neu };
}
/** Führt eine Aktion aus und merkt sich, ob sie läuft oder schiefging. */
export function useAktion() {
  const [laeuft, setLaeuft] = useState(false), [fehler, setFehler] = useState<KontoFehler>();
  const los = useCallback(async (f: () => Promise<unknown>) => {
    setLaeuft(true); setFehler(undefined);
    try { await f(); return true; } catch (e) { setFehler(alsFehler(e)); return false; } finally { setLaeuft(false); }
  }, []);
  return { laeuft, fehler, los, setFehler };
}
