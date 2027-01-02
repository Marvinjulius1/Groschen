import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { KONTEN_AN, KONTOPFLICHT } from '@/config/konto';
import { NEUE_AM_TAG } from '@/config/spiel';
import { useStand } from '@/state/stand';
import { alsFehler, KontoFehler, server, supabase, type Schalter } from './dienst';
import { mussKonto } from './pflicht';
import type { MeinKonto } from './typen';

const MERKER = 'groschen.konto.v1';
interface Merker { ich: MeinKonto | null; schalter: Schalter; einladung: string | null }
const LEER: Merker = { ich: null, schalter: { kontopflicht: KONTOPFLICHT, neue_am_tag: NEUE_AM_TAG, anmeldung: { apple: false, google: false } }, einladung: null };

interface KontoWert {
  bereit: boolean; ich: MeinKonto | null; schalter: Schalter;
  /** Name der Person, über deren Link man gekommen ist. */
  einladung: string | null; merkeEinladung: (name: string | null) => void;
  muss: boolean; netz: 'ok' | 'offline' | 'stoerung' | 'neu_anmelden';
  setzeIch: (k: MeinKonto) => void;
  /** Nach dem Anmelden: true, wenn schon ein Profil da ist. Holt dann den Stand vom Server. */
  verbinde: (trotzdem?: boolean) => Promise<boolean>;
  abgleichen: () => Promise<void>;
  /** Wirft 'wartet_noch', wenn etwas ungesichert ist. Mit trotzdem = true geht es verloren. */
  abmelden: (trotzdem?: boolean) => Promise<void>;
  loeschen: (behalten: boolean) => Promise<void>;
}
const Kontext = createContext<KontoWert | null>(null);

export function KontoProvider({ children }: { children: ReactNode }) {
  const { stand, bereit: standDa, tu } = useStand();
  const [m, setM] = useState<Merker>(LEER), [bereit, setBereit] = useState(!KONTEN_AN), [netz, setNetz] = useState<KontoWert['netz']>('ok');
  const aktuell = useRef(stand), laeuft = useRef<Promise<void> | null>(null), versuch = useRef(0), wecker = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { aktuell.current = stand; }, [stand]);

  useEffect(() => {
    if (!KONTEN_AN) return;
    AsyncStorage.getItem(MERKER).then((t) => { if (t) { const x = JSON.parse(t) as Partial<Merker>; setM({ ...LEER, ...x, schalter: { ...LEER.schalter, ...x.schalter } }); } }).catch(() => {}).finally(() => {
      setBereit(true);
      // Erst jetzt, sonst überschreibt der gemerkte Stand die frischen Schalter vom Server.
      server.schalter().then((s) => setM((x) => ({ ...x, schalter: { ...x.schalter, ...s } }))).catch(() => {});
    });
  }, []);
  useEffect(() => { if (KONTEN_AN && bereit) AsyncStorage.setItem(MERKER, JSON.stringify(m)).catch(() => {}); }, [m, bereit]);

  const setzeIch = useCallback((ich: MeinKonto) => setM((x) => ({ ...x, ich })), []);
  const merkeEinladung = useCallback((einladung: string | null) => setM((x) => (x.einladung === einladung ? x : { ...x, einladung })), []);

  const abgleichen = useCallback(() => {
    if (!supabase || !aktuell.current.konto) return Promise.resolve();
    laeuft.current ??= (async () => {
      clearTimeout(wecker.current);
      const konto = aktuell.current.konto, teil = aktuell.current.warteliste.slice(0, 100);
      try {
        const { stand: neu, spaeter } = await server.abgleichen(teil);
        // Zwischendurch abgemeldet oder gewechselt? Dann gehört die Antwort nicht mehr hierher.
        if (aktuell.current.konto !== konto || neu.id !== konto) return;
        tu({ t: 'server', stand: neu, erledigt: teil.map((e) => e.id).filter((id) => !spaeter.includes(id)) });
        setzeIch(neu); setNetz('ok'); versuch.current = 0;
      } catch (e) {
        const art = alsFehler(e).art;
        setNetz(art === 'nicht_angemeldet' || art === 'kein_profil' ? 'neu_anmelden' : art === 'offline' ? 'offline' : 'stoerung');
        wecker.current = setTimeout(() => { abgleichRef.current(); }, Math.min(600000, 15000 * 2 ** versuch.current++));
      }
    })().finally(() => { laeuft.current = null; });
    return laeuft.current;
  }, [tu, setzeIch]);
  const abgleichRef = useRef<() => void>(() => {});
  useEffect(() => { abgleichRef.current = () => void abgleichen(); }, [abgleichen]);

  // Kurz nach jeder Änderung, beim Start und wenn die App wieder nach vorne kommt.
  const wartet = stand.warteliste.length;
  useEffect(() => { if (!standDa || !stand.konto) return; const t = setTimeout(() => abgleichRef.current(), wartet ? 1200 : 0); return () => clearTimeout(t); }, [standDa, stand.konto, wartet]);
  useEffect(() => { const a = AppState.addEventListener('change', (s) => { if (s === 'active') abgleichRef.current(); }); return () => { a.remove(); clearTimeout(wecker.current); }; }, []);

  // Was Groschen trägt, sehen auch andere. Erst wenn alle Käufe beim Server sind, sonst kennt er das Teil noch nicht. Klappt es nicht, versucht es der nächste Abgleich.
  const { konto, kleidOffen, traegt } = stand, meinIch = m.ich;
  useEffect(() => {
    if (!konto || !kleidOffen || wartet || meinIch?.id !== konto) return;
    const t = setTimeout(() => { server.zubehoer(traegt).then((neu) => { if (aktuell.current.konto !== neu.id) return; tu({ t: 'kleidGesichert', traegt }); setzeIch(neu); }).catch(() => {}); }, 900);
    return () => clearTimeout(t);
  }, [konto, kleidOffen, traegt, wartet, meinIch, tu, setzeIch]);

  // Dasselbe für den Bahnhof: Was dort steht, sehen auch Nachbarn.
  const { bahnhof, bahnhofOffen } = stand;
  useEffect(() => {
    if (!konto || !bahnhofOffen || wartet || meinIch?.id !== konto) return;
    const t = setTimeout(() => { server.bahnhofEinrichten(bahnhof).then((neu) => { if (aktuell.current.konto !== neu.id) return; tu({ t: 'bahnhofGesichert', bahnhof }); setzeIch(neu); }).catch(() => {}); }, 900);
    return () => clearTimeout(t);
  }, [konto, bahnhofOffen, bahnhof, wartet, meinIch, tu, setzeIch]);

  const verbinde = useCallback(async (trotzdem = false) => {
    let ich = await server.meinStand();
    if (!ich) return false;
    const s = aktuell.current;
    if (s.konto && s.konto !== ich.id && s.warteliste.length && !trotzdem) throw new KontoFehler('anderes_konto');
    // Nur ein Stand ohne Besitzer wird übernommen. So landet nie der Fortschritt einer anderen Person im Konto.
    if (!s.konto && (s.groschen || Object.keys(s.stufen).length || Object.keys(s.mythen).length)) ich = await server.uebernehmen(s);
    tu({ t: 'server', stand: ich, erledigt: [] });
    setzeIch(ich); setNetz('ok');
    if (s.konto) setTimeout(() => abgleichRef.current(), 100);
    return true;
  }, [tu, setzeIch]);
  const raus = useCallback(async () => { await server.abmelden().catch(() => {}); setM((x) => ({ ...x, ich: null })); setNetz('ok'); }, []);
  const abmelden = useCallback(async (trotzdem = false) => {
    for (let i = 0; i < 3 && aktuell.current.warteliste.length; i++) { await abgleichen(); await new Promise((r) => setTimeout(r, 60)); }
    if (aktuell.current.warteliste.length && !trotzdem) throw new KontoFehler('wartet_noch');
    tu({ t: 'abgemeldet' }); await raus();
  }, [abgleichen, raus, tu]);
  const loeschen = useCallback(async (behalten: boolean) => { await server.loeschen(); tu({ t: 'kontoGeloescht', behalten }); await raus(); }, [raus, tu]);

  const ich = stand.konto && m.ich?.id === stand.konto ? m.ich : null, muss = KONTEN_AN && mussKonto(stand, m.schalter.kontopflicht);
  const wert = useMemo(() => ({ bereit, ich, schalter: m.schalter, einladung: m.einladung, merkeEinladung, muss, netz, setzeIch, verbinde, abgleichen, abmelden, loeschen }),
    [bereit, ich, m.schalter, m.einladung, merkeEinladung, muss, netz, setzeIch, verbinde, abgleichen, abmelden, loeschen]);
  return <Kontext.Provider value={wert}>{children}</Kontext.Provider>;
}
export function useKonto() { const k = useContext(Kontext); if (!k) throw new Error('KontoProvider fehlt'); return k; }
