import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { ergaenzt, START, weiter, type Aktion, type Stand } from './regeln';

export * from './regeln';

const SCHLUESSEL = 'groschen.stand.v1';
const Kontext = createContext<{ stand: Stand; bereit: boolean; tu: (a: Aktion) => void } | null>(null);

/** Zufällige Kennung im UUID-Format. Sie muss nur eindeutig sein, nicht geheim. */
const kennung = () => 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16));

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
  const tu = useCallback((a: Aktion) => dispatch({ ...a, eid: kennung() }), []);
  const wert = useMemo(() => ({ stand, bereit, tu }), [stand, bereit, tu]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
export function useStand() {
  const k = useContext(Kontext);
  if (!k) throw new Error('StandProvider fehlt');
  return k;
}
