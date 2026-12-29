import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { MARKE } from '@/config/marke';
import { MYTHEN } from '@/content';
import { mythosHeute } from '@/lesson/mythos';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { ERFOLGE } from '@/state/erfolge';
import { LOHN_FEST, useStand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Knopf, Tipp } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

/** Kurze Runde für zwischendurch: ein Satz, zwei Knöpfe, eine Erklärung. */
export default function MythosSeite() {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), ruhig = useRuhig();
  const [m, setM] = useState(() => mythosHeute(stand.mythen));
  const [wahl, setWahl] = useState<boolean>();
  const da = Object.keys(stand.mythen).length, richtig = wahl === m?.wahr, neu = ERFOLGE.filter((e) => stand.erfolgeNeu.includes(e.id));
  if (!m) return <Seite titel="Alle geprüft." unten={<Knopf text="Zurück" onPress={zurueck} />}><Text style={T.text}>Du hast alle {MYTHEN.length} Geldmythen durch. Erzähl einen davon weiter.</Text></Seite>;
  const antworte = (a: boolean) => { setWahl(a); tu({ t: 'mythos', id: m.id, antwort: a === m.wahr }); if (a === m.wahr) g.groschen(); else g.kante(); };
  const naechster = () => { tu({ t: 'erfolgeGesehen' }); setM(mythosHeute({ ...stand.mythen, [m.id]: true })); setWahl(undefined); };
  return (
    <Seite titel="Stimmt das?" unten={wahl !== undefined && <><Knopf text="Noch einer" onPress={naechster} /><Knopf art="leise" text="Reicht für heute" onPress={() => { tu({ t: 'erfolgeGesehen' }); if (router.canGoBack()) router.back(); else router.replace('/stadt'); }} /></>}>
      <View style={{ gap: 20 }}>
        <View style={{ alignItems: 'center' }}><BewegteFigur key={`${m.id}${wahl}`} auftritt={wahl === undefined ? 'da' : richtig ? 'faellt' : 'kante'} funken={wahl !== undefined && richtig} groesse={120} mimik={wahl === undefined ? 'denkt' : richtig ? 'froh' : 'frech'} /></View>
        <Text style={[T.titel, { fontSize: 28, lineHeight: 35, textAlign: 'center' }]}>{m.satz}</Text>
        {wahl === undefined ? <View style={{ flexDirection: 'row', gap: 12 }}>
          {[true, false].map((a) => <Tipp key={String(a)} onPress={() => antworte(a)} style={{ flex: 1, minHeight: 92, borderRadius: 30, alignItems: 'center', justifyContent: 'center', backgroundColor: a ? '#7FDDAA' : '#FFAA9F' }}><Text style={[T.titel, { fontSize: 23, color: F.schwarz }]}>{a ? 'Stimmt' : 'Quatsch'}</Text></Tipp>)}
        </View> : <Animated.View entering={ruhig ? undefined : FadeInDown.duration(260)} accessibilityLiveRegion="polite" style={{ backgroundColor: richtig ? F.gruenHell : F.koralleHell, borderRadius: 30, padding: 20, gap: 8 }}>
          <Text style={T.titel}>{richtig ? 'Richtig erkannt.' : 'Reingefallen. Passiert.'}</Text>
          <Text style={T.fett}>{m.wahr ? 'Das stimmt.' : 'Das ist Quatsch.'}</Text>
          <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{m.warum}</Text>
          <Text style={T.klein}>+{LOHN_FEST.mythos} {MARKE.waehrung} fürs Nachdenken, egal wie du getippt hast.</Text>
        </Animated.View>}
        {wahl !== undefined && neu.map((e) => <View key={e.id} accessible accessibilityLabel={`Neues Abzeichen: ${e.name}. ${e.text}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.gelbHell, borderRadius: 30, padding: 18 }}><Abzeichen e={e} groesse={76} /><View style={{ flex: 1 }}><Text style={T.klein}>Neues Abzeichen</Text><Text style={T.fett}>{e.name}</Text><Text style={T.neben}>{e.text}</Text></View></View>)}
        <Text style={[T.klein, { textAlign: 'center' }]}>{da} von {MYTHEN.length} geprüft</Text>
      </View>
    </Seite>
  );
}
