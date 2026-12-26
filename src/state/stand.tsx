import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';
import { DEKO, gebaeudeZuLektion } from '@/content';

export type Modus = 'lektion' | 'wiederholung' | 'profi';
export const STUFE: Record<Modus, 1 | 2 | 3> = { lektion: 1, wiederholung: 2, profi: 3 };
/** Beim ersten Mal gibt es den vollen Betrag, danach einen kleinen fürs Üben. */
const LOHN: Record<Modus, number> = { lektion: 40, wiederholung: 25, profi: 35 };
const LOHN_UEBEN = 5;
export const KI_FRAGEN_FREI = 5;

export interface Stand {
  v: 1; begruesst: boolean; groschen: number; stufen: Record<string, number>; deko: string[];
  ki: { tag: string; anzahl: number }; einstellungen: { ton: boolean; haptik: boolean; ruhig: boolean };
}
const START: Stand = { v: 1, begruesst: false, groschen: 0, stufen: {}, deko: [], ki: { tag: '', anzahl: 0 }, einstellungen: { ton: true, haptik: true, ruhig: false } };

type Aktion =
  | { t: 'geladen'; stand: Stand } | { t: 'begruesst' } | { t: 'geschafft'; lektion: string; modus: Modus }
  | { t: 'deko'; id: string } | { t: 'ki' } | { t: 'einstellung'; name: keyof Stand['einstellungen'] } | { t: 'neustart' };

export const heute = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

/** Was bringt dieser Abschluss? Eine Stufe kann nur steigen, nie fallen. */
export function belohnung(s: Stand, lektion: string, modus: Modus) {
  const g = gebaeudeZuLektion(lektion);
  const alt = g ? (s.stufen[g.id] ?? 0) : 0;
  const neu = Math.max(alt, STUFE[modus] === alt + 1 ? alt + 1 : alt);
  return { gebaeude: g, alt, neu, groschen: neu > alt ? LOHN[modus] : LOHN_UEBEN };
}

function weiter(s: Stand, a: Aktion): Stand {
  switch (a.t) {
    case 'geladen': return a.stand;
    case 'begruesst': return { ...s, begruesst: true };
    case 'geschafft': {
      const b = belohnung(s, a.lektion, a.modus);
      return { ...s, groschen: s.groschen + b.groschen, stufen: b.gebaeude ? { ...s.stufen, [b.gebaeude.id]: b.neu } : s.stufen };
    }
    case 'deko': {
      const d = DEKO.find((x) => x.id === a.id);
      if (!d || d.pro || s.deko.includes(a.id) || s.groschen < d.preis) return s;
      return { ...s, groschen: s.groschen - d.preis, deko: [...s.deko, a.id] };
    }
    case 'ki': return { ...s, ki: s.ki.tag === heute() ? { ...s.ki, anzahl: s.ki.anzahl + 1 } : { tag: heute(), anzahl: 1 } };
    case 'einstellung': return { ...s, einstellungen: { ...s.einstellungen, [a.name]: !s.einstellungen[a.name] } };
    case 'neustart': return { ...START, einstellungen: s.einstellungen };
  }
}

const SCHLUESSEL = 'groschen.stand.v1';
const Kontext = createContext<{ stand: Stand; bereit: boolean; tu: (a: Aktion) => void } | null>(null);

export function StandProvider({ children }: { children: ReactNode }) {
  const [[stand, bereit], dispatch] = useReducer(
    ([s, b]: [Stand, boolean], a: Aktion): [Stand, boolean] => [weiter(s, a), b || a.t === 'geladen'], [START, false]);
  const geladen = useRef(false);
  useEffect(() => {
    AsyncStorage.getItem(SCHLUESSEL)
      .then((t) => {
        const d = t ? (JSON.parse(t) as Partial<Stand>) : {};
        dispatch({ t: 'geladen', stand: { ...START, ...d, einstellungen: { ...START.einstellungen, ...d.einstellungen } } });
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
export const kiUebrig = (s: Stand) => Math.max(0, KI_FRAGEN_FREI - (s.ki.tag === heute() ? s.ki.anzahl : 0));
