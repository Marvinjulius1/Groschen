import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { ergaenzt, START, weiter, type Aktion, type Stand } from './regeln';

export * from './regeln';

const SCHLUESSEL = 'groschen.stand.v1';
const Kontext = createContext<{ stand: Stand; bereit: boolean; tu: (a: Aktion) => void } | null>(null);

export function StandProvider({ children }: { children: ReactNode }) {
  const [[stand, bereit], dispatch] = useReducer(
    ([s, b]: [Stand, boolean], a: Aktion): [Stand, boolean] => [weiter(s, a), b || a.t === 'geladen'], [START, false]);
  const geladen = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(SCHLUESSEL)
      .then((t) => {
        dispatch({ t: 'geladen', stand: ergaenzt(t ? (JSON.parse(t) as Partial<Stand>) : {}) });
      })
      .catch(() => dispatch({ t: 'geladen', stand: START }));
  }, []);
  useEffect(() => {
    if (!bereit) return;
    if (!geladen.current) { geladen.current = true; return; }
    AsyncStorage.setItem(SCHLUESSEL, JSON.stringify(stand)).catch(() => {});
  }, [stand, bereit]);
  const wert = useMemo(() => ({ stand, bereit, tu: dispatch }), [stand, bereit]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
export function useStand() {
  const k = useContext(Kontext);
  if (!k) throw new Error('StandProvider fehlt');
  return k;
}
