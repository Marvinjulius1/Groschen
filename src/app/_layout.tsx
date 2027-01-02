import { Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold, useFonts } from '@expo-google-fonts/geist';
import { router, Stack, usePathname } from 'expo-router';
import { getFocusedRouteNameFromRoute } from 'expo-router/react-navigation';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { KontoProvider, useKonto } from '@/konto/Konto';
import { StandProvider, useStand } from '@/state/stand';
import { plane } from '@/state/erinnerung';
import { flammeAm } from '@/state/flamme';
import { heute } from '@/state/regeln';
import { SPIELBAR } from '@/content';
import { naechsteNachfrage } from '@/state/auffrischen';
import { richteEin } from '@/lib/erinnern';
import { useRuhig } from '@/lib/gefuehl';
import { Start } from '@/ui/Start';
import { useNacht } from '@/city/useNacht';
import { ThemaProvider, useThema } from '@/ui/Thema';
import { F } from '@/ui/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});
const ladebildWeg = () => { SplashScreen.hideAsync().catch(() => {}); };

/** Diese Seiten bleiben immer offen, auch wenn ein Konto nötig ist. */
const OFFEN = /^\/($|willkommen|stadt|konto$|einstellungen|erinnerung|ziel|spickzettel|quellen|regeln|besuch\/)/;

function Seiten() {
  const dunkel = useThema(), nacht = useNacht();
  const { bereit, stand } = useStand(), ruhig = useRuhig();
  const [schrift, schriftFehler] = useFonts({ Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold });
  const { bereit: kontoDa, muss } = useKonto(), pfad = usePathname(), sperre = useRef(muss);
  const los = bereit && kontoDa && (schrift || !!schriftFehler);
  // Beim Öffnen zwinkert Groschen einmal. Mit "Bewegung reduzieren" geht es sofort los.
  const [start, setStart] = useState<'zwinkert' | 'frei' | 'weg'>('zwinkert');
  useEffect(() => { if (los && ruhig) ladebildWeg(); }, [los, ruhig]);
  useEffect(() => { sperre.current = muss; }, [muss]);
  // Geprüft wird nur beim Seitenwechsel. So kann man eine Lektion immer in Ruhe zu Ende bringen.
  useEffect(() => { if (los && sperre.current && !OFFEN.test(pfad)) router.replace('/konto'); }, [los, pfad]);
  // Erinnerungen planen wir bei jedem Öffnen und nach jedem Lernen neu. So kommt nie eine, wenn man heute schon da war.
  const { erinnerung } = stand.einstellungen, gelernt = stand.flamme.letzter, allesDa = SPIELBAR.every((g) => stand.stufen[g.id] > 0);
  const fragtAb = naechsteNachfrage(stand);
  useEffect(() => {
    if (!los) return;
    const jetzt = () => { richteEin(plane(erinnerung, new Date(), flammeAm(stand.flamme, heute()).heute, allesDa, fragtAb)); };
    jetzt(); const a = AppState.addEventListener('change', (s) => { if (s === 'active') jetzt(); });
    return () => a.remove();
  }, [los, erinnerung, gelernt, allesDa, fragtAb]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!los) return null;
  const blatt = { presentation: 'modal' as const };
  // Beim allerersten Öffnen wartet die Begrüßung, damit man ihre Bewegung von Anfang an sieht.
  const seiten = ruhig || stand.begruesst || start !== 'zwinkert';
  // Farbe von Uhrzeit, WLAN und Akku. Oben auf der Stadtseite ist Himmel, dort zählt die Tageszeit und nicht das Aussehen der App.
  // Auf dem iPhone entscheidet die Seite im Stack, <StatusBar> gilt dort nur, solange noch keine Seite da ist. Deshalb steht es an beiden Stellen.
  const leiste = (seite: string) => ((!ruhig && start === 'zwinkert') || (seite === 'stadt' ? nacht : dunkel) ? 'light' as const : 'dark' as const);
  return (<>
    <StatusBar style={leiste(pfad.slice(1))} />
    {seiten && <Stack screenOptions={({ route }) => ({ headerShown: false, statusBarStyle: leiste(route.name === '(tabs)' ? getFocusedRouteNameFromRoute(route) ?? 'stadt' : route.name), contentStyle: { backgroundColor: F.weiss }, animation: ruhig ? 'fade' : 'default' })}>
      <Stack.Screen name="index" />
      <Stack.Screen name="willkommen" options={{ animation: 'fade' }} />
      <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
      <Stack.Screen name="besuch/[name]" />
      <Stack.Screen name="lektion/[id]" options={{ gestureEnabled: false }} />
      {['nachbarn', 'flamme', 'erfolge', 'abzeichen/[id]', 'ereignisse', 'bild', 'rechner', 'lexikon', 'spickzettel', 'ziel', 'quiz/index', 'quiz/[id]', 'frag', 'pro', 'einstellungen', 'erinnerung', 'quellen', 'konto', 'bahnhof', 'bahnhof-bauen', 'profil-bauen', 'sichtbarkeit', 'konto-verwalten', 'einladen', 'regeln', 'meldungen'].map((n) => <Stack.Screen key={n} name={n} options={blatt} />)}
    </Stack>}
    {!ruhig && start !== 'weg' && <Start onDa={ladebildWeg} onFrei={() => setStart('frei')} onWeg={() => setStart('weg')} />}
  </>);
}
export default function Wurzel() {
  return <SafeAreaProvider><StandProvider><ThemaProvider><KontoProvider><Seiten /></KontoProvider></ThemaProvider></StandProvider></SafeAreaProvider>;
}
