import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInRight, SlideInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARKE } from '@/config/marke';
import { lektion } from '@/content';
import type { Lektion } from '@/content/typen';
import { nachAntwort, silben, startPlan } from '@/lesson/ablauf';
import { LektionsBild } from '@/lesson/Bilder';
import { FrageAnsicht, type Antwort } from '@/lesson/FrageAnsicht';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { belohnung, useStand, type Modus } from '@/state/stand';
import { Knopf, MiniMuenze, RundKnopf, Tipp } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { zurueck } from '@/ui/Seite';
import { BREITE, F, T } from '@/ui/theme';

export default function LektionSeite() {
  const p = useLocalSearchParams<{ id: string; modus?: Modus }>();
  const l = lektion(p.id);
  useEffect(() => { if (!l) router.replace('/stadt'); }, [l]);
  return l ? <Spiel l={l} modus={p.modus ?? 'lektion'} /> : null;
}

function Spiel({ l, modus }: { l: Lektion; modus: Modus }) {
  const g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets();
  const [plan, setPlan] = useState(() => startPlan(l, modus));
  const [i, setI] = useState(0);
  const [antwort, setAntwort] = useState<Antwort | null>(null);
  const [blatt, setBlatt] = useState(0);
  const { width } = useWindowDimensions();
  const rolle = useRef<ComponentRef<typeof ScrollView>>(null);
  const s = plan[i];
  if (!s) return <Abschluss l={l} modus={modus} />;

  const weiter = () => { setAntwort(null); setBlatt(0); setI(i + 1); rolle.current?.scrollTo({ y: 0, animated: false }); };
  const beantwortet = (a: Antwort) => {
    if (antwort) return;
    setAntwort(a);
    setPlan(nachAntwort(plan, s, a.richtig));
    if (a.richtig) g.groschen(); else g.kante();
  };
  const karte = s.typ === 'karte';
  const titel = karte ? s.karte.titel : s.frage.frage;
  const beispiel = karte ? s.karte.beispiel : s.frage.beispiel;
  const bild = karte ? s.karte.bild : s.frage.bild;
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.leiste, { paddingTop: r.top + 8 }]}>
        <View style={{ marginLeft: -10 }}><RundKnopf name="zu" label="Lektion verlassen" onPress={zurueck} leer /></View>
        <Fortschritt teil={(i + (antwort ? 1 : 0)) / plan.length} />
        <Tipp onPress={() => router.push({ pathname: '/frag', params: { lektion: l.id } })} style={st.frag}><Text maxFontSizeMultiplier={1.15} style={[T.fett, { fontSize: 16 }]}>Frag {MARKE.figur}</Text></Tipp>
      </View>
      <ScrollView ref={rolle} style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ padding: 22, paddingTop: 14, paddingBottom: antwort ? blatt + 16 : 24, flexGrow: 1 }}>
        <Animated.View key={s.schluessel} entering={ruhig ? undefined : FadeInRight.duration(240)} style={{ gap: 22 }}>
          <View style={{ flexDirection: 'row', gap: 10, minHeight: 96 }}>
            <View style={{ flex: 1, gap: 4 }}>
              {!karte && s.nochmal && <Text style={T.neben}>Noch mal, anders gefragt</Text>}
              <Text accessibilityRole="header" style={[T.gross, titel.length > 34 || width < 360 ? { fontSize: width < 360 ? 23 : 26, lineHeight: width < 360 ? 28 : 31, letterSpacing: -0.7 } : { fontSize: 33, lineHeight: 37 }]} accessibilityLabel={titel}>{silben(titel)}</Text>
            </View>
            <BewegteFigur key={`${s.schluessel}${antwort ? 'x' : ''}`} auftritt={!antwort ? 'da' : antwort.richtig ? 'faellt' : 'kante'} groesse={96}
              mimik={antwort ? (antwort.richtig ? 'froh' : 'denkt') : karte ? (s.karte.figur ?? 'neutral') : 'denkt'} />
          </View>
          {karte && <Text style={T.text}>{s.karte.text}</Text>}
          {bild && <LektionsBild bild={bild} lektion={l} />}
          {beispiel && <Tipp onPress={() => router.push({ pathname: '/quellen', params: { lektion: l.id } })} style={{ minHeight: 32, justifyContent: 'center', marginTop: -12 }} hitSlop={8} label="Beispiel. Annahmen und Quellen ansehen"><Text style={T.klein}>Beispielrechnung. <Text style={{ textDecorationLine: 'underline' }}>Annahmen und Quellen</Text></Text></Tipp>}
          {!karte && <FrageAnsicht frage={s.frage} schluessel={s.schluessel} gesperrt={!!antwort} onAntwort={beantwortet} />}
        </Animated.View>
      </ScrollView>
      {karte && <View style={[st.fuss, { paddingBottom: Math.max(r.bottom, 18) }]}><Knopf text={i === 0 ? 'Und dann?' : 'Weiter'} onPress={weiter} /></View>}
      {antwort && (
        <Animated.View entering={ruhig ? undefined : SlideInDown.delay(260).duration(340)} onLayout={(e) => setBlatt(e.nativeEvent.layout.height)} accessibilityLiveRegion="polite"
          style={[st.urteil, { backgroundColor: antwort.richtig ? F.gruenHell : F.koralleHell, paddingBottom: Math.max(r.bottom, 18) }]}>
          <View style={st.meine}><Text style={T.fett}>{antwort.meine}</Text></View>
          <Text accessibilityRole="header" style={[T.titel, { fontSize: 29, lineHeight: 34 }]}>{antwort.richtig ? 'Groschen gefallen.' : 'Fast. Er wackelt noch.'}</Text>
          <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{antwort.warum}</Text>
          {!antwort.richtig && antwort.loesung && <Text style={T.fett}>{antwort.loesung}</Text>}
          <View style={{ height: 6 }} />
          <Knopf text="Weiter" onPress={weiter} />
        </Animated.View>
      )}
    </View>
  );
}
function Fortschritt({ teil }: { teil: number }) {
  const ruhig = useRuhig(), w = useSharedValue(teil);
  useEffect(() => { w.value = ruhig ? teil : withTiming(teil, { duration: 350 }); }, [teil, ruhig, w]);
  const stil = useAnimatedStyle(() => ({ width: `${Math.max(3, w.value * 100)}%` }));
  return <View accessibilityRole="progressbar" accessibilityLabel="Fortschritt" accessibilityValue={{ min: 0, max: 100, now: Math.round(teil * 100) }} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: '#E8EAED', overflow: 'hidden' }}><Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: F.gruen }, stil]} /></View>;
}

const FERTIG: Record<Modus, string> = { lektion: 'Der Groschen ist gefallen.', wiederholung: 'Das sitzt.', profi: 'Profi. Punkt.' };
function Abschluss({ l, modus }: { l: Lektion; modus: Modus }) {
  const { stand, tu } = useStand(), g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets();
  // Die Belohnung wird einmal berechnet und sofort gespeichert. So geht sie auch mit der Zurück-Taste nicht verloren.
  const [b] = useState(() => belohnung(stand, l.id, modus));
  const erledigt = useRef(false);
  const waechst = b.neu > b.alt;
  useEffect(() => {
    if (erledigt.current) return;
    erledigt.current = true;
    tu({ t: 'geschafft', lektion: l.id, modus });
    g.groschen();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const fertig = () => {
    router.dismissTo({ pathname: '/stadt', params: waechst && b.gebaeude ? { neu: b.gebaeude.id, alt: String(b.alt) } : {} });
  };
  const sicht = useSharedValue(ruhig ? 1 : 0);
  useEffect(() => { sicht.value = withDelay(500, withTiming(1, { duration: 350 })); }, [sicht]);
  const stil = useAnimatedStyle(() => ({ opacity: sicht.value, transform: [{ translateY: (1 - sicht.value) * 16 }] }));
  return (
    <View style={{ flex: 1, backgroundColor: F.gelbHell, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: r.top + 24, gap: 20 }}>
        <View style={{ alignItems: 'center' }}><BewegteFigur auftritt="faellt" hoehe={420} groesse={170} mimik="froh" /></View>
        <Text accessibilityRole="header" style={[T.gross, { fontSize: 38, lineHeight: 42, textAlign: 'center' }]}>{FERTIG[modus]}</Text>
        <Animated.View style={[{ gap: 20 }, stil]}>
          <View style={st.lohn} accessible accessibilityLabel={`${b.groschen} ${MARKE.waehrung} verdient`}><MiniMuenze groesse={26} /><Text style={T.titel}>+{b.groschen} {MARKE.waehrung}</Text></View>
          {modus === 'lektion' && <View style={{ backgroundColor: F.weiss, borderRadius: 28, padding: 20, gap: 10 }}><Text style={T.fett}>Das weißt du jetzt</Text>{l.gelernt.map((t) => <Text key={t} style={[T.text, { fontSize: 18, lineHeight: 25 }]}>{t}</Text>)}</View>}
          <Text style={[T.klein, { textAlign: 'center' }]}>{MARKE.waehrung} gibt es nur in der App. Sie haben keinen echten Geldwert.</Text>
        </Animated.View>
      </ScrollView>
      <View style={[st.fuss, { paddingBottom: Math.max(r.bottom, 18) }]}><Knopf text={!waechst ? 'Zurück zur Stadt' : b.alt === 0 ? `${b.gebaeude?.name} bauen` : `${b.gebaeude?.name} ausbauen`} onPress={fertig} /></View>
    </View>
  );
}
const st = StyleSheet.create({
  leiste: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
  frag: { minHeight: 44, borderRadius: 22, backgroundColor: '#EEF0F2', paddingHorizontal: 14, justifyContent: 'center' },
  fuss: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingTop: 10 },
  urteil: { position: 'absolute', bottom: 0, width: '100%', maxWidth: BREITE, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 22, paddingTop: 24, gap: 10 },
  meine: { alignSelf: 'flex-start', backgroundColor: F.weiss, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 9 },
  lohn: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: F.weiss, borderRadius: 28, paddingHorizontal: 22, height: 56 },
});
