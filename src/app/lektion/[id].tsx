import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInRight, SlideInDown, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARKE } from '@/config/marke';
import { gebaeudeZuLektion, lektion } from '@/content';
import { ERFOLGE, freieAufgaben, istFrei, type Erfolg } from '@/state/erfolge';
import { Abzeichen, DrehAbzeichen } from '@/ui/Abzeichen';
import type { Lektion } from '@/content/typen';
import { frischPlan, mixPlan, nachAntwort, planAus, silben, sonderPlan, startPlan, type Schritt } from '@/lesson/ablauf';
import { LektionsBild } from '@/lesson/Bilder';
import { FrageAnsicht, type Antwort } from '@/lesson/FrageAnsicht';
import { FragKnopf } from '@/lesson/FragKnopf';
import { fertigSpruch, spruch, type Lage } from '@/lesson/sprueche';
import { ERINNERN_GEHT } from '@/lib/erinnern';
import { fragtNach } from '@/state/erinnerung';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { belohnung, LOHN_FEST, lohnMix, useStand, type Modus } from '@/state/stand';
import { ErsterTag } from '@/ui/ErsterTag';
import { Knopf, MiniMuenze, MiniSchein, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { zurueck } from '@/ui/Seite';
import { Flamme, WACHSTUM } from '@/ui/Flamme';
import { Hinweis } from '@/ui/Hinweis';
import { useThema } from '@/ui/Thema';
import { danach } from '@/state/auffrischen';
import { flammeAm } from '@/state/flamme';
import { FERTIG, heute, tagVoll } from '@/state/regeln';
import { SCHEINE } from '@/config/spiel';
import { ersterAusbau, scheineVerdient, viertelMit, volleWochen } from '@/state/bahnhof';
import { useKonto } from '@/konto/Konto';
import { BREITE, F, T, stil } from '@/ui/theme';

/** Ein neuer Versuch an einer Sonderaufgabe fängt ganz von vorn an, mit neuen Fragen. */
export default function LektionSeite() {
  const { versuch } = useLocalSearchParams<{ versuch?: string }>();
  return <Durchgang key={versuch ?? ''} />;
}
function Durchgang() {
  const p = useLocalSearchParams<{ id: string; modus?: Modus; abzeichen?: string; /** Nachfrage zu diesem Gebäude. */ haus?: string }>();
  const { stand } = useStand(), { schalter } = useKonto();
  const mix = p.id === 'mix', nachfrage = p.id === 'auffrischen' ? p.haus : undefined, [sonder] = useState(() => (p.id === 'sonder' ? ERFOLGE.find((e) => e.id === p.abzeichen && istFrei(e, stand)) : undefined)), l = lektion(p.id), modus = p.modus ?? 'lektion';
  const [anfang] = useState((): { plan: Schritt[]; i: number } => {
    if (mix) return { plan: mixPlan(stand, String(Date.now() % 1e7)), i: 0 };
    if (nachfrage) return { plan: frischPlan(stand, nachfrage, String(Date.now() % 1e7)), i: 0 };
    if (sonder) return { plan: sonderPlan(sonder, stand, String(Date.now() % 1e7)), i: 0 };
    if (!l) return { plan: [], i: 0 };
    const a = stand.angefangen;
    const plan = a?.lektion === l.id && a.modus === modus ? planAus(l, a) : null;
    return plan && a ? { plan, i: a.i } : { plan: startPlan(l, modus), i: 0 };
  });
  // Sind die Bauplätze für heute voll, erklärt das die Stadt.
  const [voll] = useState(() => !!l && !mix && !sonder && tagVoll(stand, l.id, schalter.neue_am_tag)), haus = gebaeudeZuLektion(p.id);
  const leer = anfang.plan.length === 0 || voll;
  useEffect(() => { if (leer) router.replace(voll && haus ? { pathname: '/stadt', params: { viertel: haus.viertel.id, haus: haus.id } } : '/stadt'); }, [leer, voll, haus]);
  return leer ? null : <Spiel l={l} modus={modus} anfang={anfang} sonder={sonder} haus={nachfrage} />;
}

/** So lange fährt das Antwortblatt hoch, und so lange wartet die Figur, bevor sie darauf fällt (ms). */
const AUF = 240, LOS = 190;
/** Ohne l ist es der Übungsmix aus mehreren Lektionen oder eine Sonderaufgabe. */
function Spiel({ l, modus, anfang, sonder, haus }: { /** Nachfrage zu diesem Gebäude. */ haus?: string; sonder?: Erfolg; l?: Lektion; modus: Modus; anfang: { plan: Schritt[]; i: number } }) {
  useThema();
  const g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets(), { tu } = useStand();
  const [plan, setPlan] = useState(anfang.plan);
  const [i, setI] = useState(anfang.i);
  const [antwort, setAntwort] = useState<(Antwort & { spruch: string }) | null>(null);
  const [start] = useState(() => String(Math.random()));
  const gesagt = useRef<Partial<Record<Lage, number>>>({});
  const [blatt, setBlatt] = useState(0), [richtige, setRichtige] = useState(0);
  const { width, height: hoch } = useWindowDimensions();
  const rolle = useRef<ComponentRef<typeof ScrollView>>(null);
  const s = plan[i];
  // Merkt sich die Stelle, damit man später hier weitermachen kann.
  useEffect(() => { if (l && i > 0 && i < plan.length) tu({ t: 'angefangen', stelle: { lektion: l.id, modus, i, schritte: plan.map((x) => x.schluessel) } }); }, [l, modus, i, plan, tu]);
  if (!s) return sonder ? <SonderAbschluss e={sonder} richtige={richtige} /> : <Abschluss l={l} modus={modus} haus={haus} />;
  const thema = lektion(s.lektion)!;

  const weiter = () => { setAntwort(null); setBlatt(0); setI(i + 1); rolle.current?.scrollTo({ y: 0, animated: false }); };
  const beantwortet = (a: Antwort) => {
    if (antwort) return;
    tu({ t: 'anleitung', schritt: FERTIG });
    const lage: Lage = !a.richtig ? 'falsch' : s.typ === 'frage' && s.nochmal ? 'nochmalRichtig' : 'richtig';
    const n = gesagt.current[lage] ?? 0;
    gesagt.current[lage] = n + 1;
    setAntwort({ ...a, spruch: spruch(lage, n, start) });
    // In der Sonderaufgabe zählt der erste Versuch, deshalb kommt dort nichts noch mal.
    if (!sonder) setPlan(nachAntwort(plan, s, a.richtig)); else if (a.richtig) setRichtige(richtige + 1);
    if (s.typ === 'frage' && !s.nochmal) tu({ t: 'antwort', frage: `${s.lektion}/${s.ganz.id}`, richtig: a.richtig });
    // Klang und Haptik kommen genau dann, wenn die Figur auf dem Blatt landet.
    const klang = a.richtig ? g.groschen : g.kante;
    if (ruhig) klang(); else setTimeout(klang, LOS + (a.richtig ? 430 : 330));
  };
  const karte = s.typ === 'karte';
  const titel = karte ? s.karte.titel : s.frage.frage;
  const beispiel = karte ? s.karte.beispiel : s.frage.beispiel;
  const bild = karte ? s.karte.bild : s.frage.bild;
  const sitz = hoch < 640 ? 62 : 88;
  const klein = !karte || !!bild, gross = width < 360 ? 24 : titel.length > 46 ? 26 : 30;
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.leiste, { paddingTop: r.top + 8 }]}>
        <View style={{ marginLeft: -10 }}><RundKnopf name="zu" label="Lektion verlassen" onPress={zurueck} leer /></View>
        <Fortschritt teil={(i + (antwort ? 1 : 0)) / plan.length} />
        {!sonder && <FragKnopf onPress={() => router.push({ pathname: '/frag', params: { lektion: thema.id } })} />}
      </View>
      <ScrollView ref={rolle} style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ padding: 22, paddingTop: 18, paddingBottom: antwort ? blatt + sitz : 24, flexGrow: 1 }}>
        <Animated.View key={s.schluessel} entering={ruhig ? undefined : FadeInRight.duration(240)} style={{ gap: 24 }}>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              {/* Nach der Antwort springt die Figur von hier auf das Antwortblatt. */}
              {klein && <View style={{ opacity: antwort ? 0 : 1 }}><BewegteFigur auftritt="da" groesse={hoch < 640 ? 52 : 60} mimik={karte ? (s.karte.figur ?? 'neutral') : 'denkt'} /></View>}
              <Text style={[T.neben, { flex: 1 }]}>{!karte && s.nochmal ? 'Noch mal, anders gefragt' : sonder ? `Sonderaufgabe, Frage ${i + 1} von ${plan.length}` : thema.titel}</Text>
            </View>
            <Text accessibilityRole="header" style={[T.gross, { fontSize: gross, lineHeight: Math.round(gross * 1.22), letterSpacing: gross * -0.015 }]} accessibilityLabel={titel}>{silben(titel)}</Text>
          </View>
          {karte && <Text style={T.text}>{s.karte.text}</Text>}
          {karte && !bild && <View style={{ alignItems: 'center', paddingTop: hoch < 640 ? 0 : 34 }}><BewegteFigur auftritt="da" groesse={hoch < 640 ? 104 : 150} mimik={s.karte.figur ?? 'neutral'} /></View>}
          {bild && <LektionsBild bild={bild} lektion={thema} />}
          {beispiel && <Tipp onPress={() => router.push({ pathname: '/quellen', params: { lektion: thema.id } })} style={{ minHeight: 32, justifyContent: 'center', marginTop: -12 }} hitSlop={8} label="Beispiel. Annahmen und Quellen ansehen"><Text style={T.klein}>Beispielrechnung. <Text style={{ textDecorationLine: 'underline' }}>Annahmen und Quellen</Text></Text></Tipp>}
          {!karte && <FrageAnsicht frage={s.frage} schluessel={s.schluessel} gesperrt={!!antwort} onAntwort={beantwortet} />}
          {!karte && !antwort && <Hinweis text="Such dir eine Antwort aus. Liegst du daneben, erkläre ich es dir." />}
        </Animated.View>
      </ScrollView>
      {karte && <View style={[st.fuss, { gap: 12, paddingBottom: Math.max(r.bottom, 18) }]}>{i < 2 && <Hinweis text={i === 0 ? 'Lies in Ruhe und tippe dann hier weiter.' : 'Etwas unklar? Oben rechts kannst du mich alles zum Thema fragen.'} />}<Knopf text={i === 0 ? 'Und dann?' : 'Weiter'} onPress={weiter} /></View>}
      {antwort && (
        <Animated.View entering={ruhig ? undefined : SlideInDown.duration(AUF)} onLayout={(e) => setBlatt(e.nativeEvent.layout.height)} accessibilityLiveRegion="polite"
          style={[st.urteil, { backgroundColor: antwort.richtig ? F.gruenHell : F.koralleHell, paddingBottom: Math.max(r.bottom, 18) }]}>
          <View style={[st.sitzt, { top: -sitz * 0.95 }]}><BewegteFigur auftritt={antwort.richtig ? 'faellt' : 'kante'} warte={LOS} groesse={sitz} mimik={antwort.richtig ? 'froh' : 'denkt'} /></View>
          <View style={{ gap: 4 }}>
            <Text testID={antwort.richtig ? 'richtig' : 'falsch'} accessibilityRole="header" style={[T.titel, { fontSize: 23, lineHeight: 30 }]}>{antwort.spruch}</Text>
            {!!antwort.meine && <Text style={T.neben}>{antwort.meine}</Text>}
          </View>
          <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{antwort.warum}</Text>
          {!antwort.richtig && antwort.loesung && <View style={st.loesung}><Text style={[T.fett, { fontSize: 17, lineHeight: 27 }]}>{antwort.loesung}</Text></View>}
          <View style={{ height: 6 }} />
          <Knopf text="Weiter" onPress={weiter} />
        </Animated.View>
      )}
    </View>
  );
}
function Fortschritt({ teil }: { teil: number }) {
  useThema();
  const ruhig = useRuhig(), w = useSharedValue(teil);
  useEffect(() => { w.value = ruhig ? teil : withTiming(teil, { duration: 350 }); }, [teil, ruhig, w]);
  const stil = useAnimatedStyle(() => ({ width: `${Math.max(3, w.value * 100)}%` }));
  return <View accessibilityRole="progressbar" accessibilityLabel="Fortschritt" accessibilityValue={{ min: 0, max: 100, now: Math.round(teil * 100) }} style={{ flex: 1, height: 8, borderRadius: 4, backgroundColor: F.linie, overflow: 'hidden' }}><Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: F.gruen }, stil]} /></View>;
}

/** Geschafft oder noch nicht. Beides ist in Ordnung, und der nächste Versuch geht sofort. */
function SonderAbschluss({ e, richtige }: { e: Erfolg; richtige: number }) {
  useThema();
  const { tu } = useStand(), g = useGefuehl(), r = useSafeAreaInsets(), erledigt = useRef(false), { fragen, noetig } = e.pruefung!, da = richtige >= noetig;
  useEffect(() => { if (erledigt.current) return; erledigt.current = true; if (da) { tu({ t: 'sonder', id: e.id }); g.groschen(); } else g.kante(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', padding: 24, paddingTop: r.top + 24, gap: 16 }}>
        {da ? <DrehAbzeichen e={e} groesse={210} /> : <BewegteFigur auftritt="kante" groesse={120} mimik="denkt" />}
        <Text accessibilityRole="header" style={[T.gross, { fontSize: 30, lineHeight: 38, textAlign: 'center', marginTop: 10 }]}>{da ? e.name : 'Fast.'}</Text>
        <Text style={[T.text, { textAlign: 'center' }]}>{da ? e.text : `${richtige} von ${fragen} saßen sofort. Für das Abzeichen brauchst du ${noetig}.`}</Text>
        <Text style={[T.neben, { textAlign: 'center' }]}>{da ? `${richtige} von ${fragen} beim ersten Versuch. Das Abzeichen bleibt für immer deins.` : 'Was gewackelt hat, kommt beim Üben noch mal dran. Du kannst es jederzeit wieder versuchen.'}</Text>
        {da && <View style={st.lohn} accessible accessibilityLabel="1 Schein verdient"><MiniSchein groesse={24} /><Text style={T.titel}>+{SCHEINE.abzeichen} Schein</Text></View>}
      </ScrollView>
      <View style={[st.fuss, { gap: 10, paddingBottom: Math.max(r.bottom, 18) }]}>
        {!da && <Knopf text="Noch mal versuchen" onPress={() => router.replace({ pathname: '/lektion/[id]', params: { id: 'sonder', abzeichen: e.id, versuch: String(Date.now()) } })} />}
        <Knopf art={da ? 'voll' : 'leise'} text={da ? 'Zu deinen Abzeichen' : 'Später'} onPress={() => (da && !router.canGoBack() ? router.replace('/erfolge') : zurueck())} />
      </View>
    </View>
  );
}
function Abschluss({ l, modus, haus }: { haus?: string; l?: Lektion; modus: Modus }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets();
  // Die Belohnung wird einmal berechnet und sofort gespeichert. So geht sie auch mit der Zurück-Taste nicht verloren.
  const [b] = useState(() => (l ? belohnung(stand, l.id, modus) : { gebaeude: undefined, alt: 0, neu: 0, groschen: lohnMix(stand) }));
  const [titel] = useState(() => fertigSpruch(l ? modus : 'mix'));
  const [ersteHeute] = useState(() => !flammeAm(stand.flamme, heute()).heute);
  const [erinnern, setErinnern] = useState(() => ERINNERN_GEHT && fragtNach(stand));
  const erledigt = useRef(false);
  const waechst = b.neu > b.alt, [scheineVorher] = useState(() => scheineVerdient(stand)), scheineNeu = scheineVerdient(stand) - scheineVorher;
  // Ein Viertel und eine volle Woche können auch zusammenfallen.
  const zaehle = () => [viertelMit(stand.stufen, 1) + viertelMit(stand.stufen, 3), volleWochen(stand.lernwochen)], [gruendeVorher] = useState(zaehle), gruende = zaehle().map((n, i) => n > gruendeVorher[i]);
  // Was durch diese Lektion an Sonderaufgaben frei geworden ist.
  const [vorher] = useState(() => freieAufgaben(stand).map((e) => e.id)), neueAufgaben = freieAufgaben(stand).filter((e) => !vorher.includes(e.id));
  const anfang = waechst && b.alt === 0 && ersterAusbau(stand);
  useEffect(() => {
    if (erledigt.current) return;
    erledigt.current = true;
    tu(l ? { t: 'geschafft', lektion: l.id, modus } : { t: 'mix', haus });
    g.groschen();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const abzeichen = ERFOLGE.filter((e) => stand.erfolgeNeu.includes(e.id));
  const fertig = () => {
    tu({ t: 'erfolgeGesehen' });
    router.dismissTo({ pathname: '/stadt', params: waechst && b.gebaeude ? { neu: b.gebaeude.id, alt: String(b.alt) } : {} });
  };
  const sicht = useSharedValue(ruhig ? 1 : 0);
  useEffect(() => { sicht.value = withDelay(500, withTiming(1, { duration: 350 })); }, [sicht]);
  const stil = useAnimatedStyle(() => ({ opacity: sicht.value, transform: [{ translateY: (1 - sicht.value) * 16 }] }));
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, paddingTop: r.top + 24, gap: 20 }}>
        <View style={{ alignItems: 'center' }}><BewegteFigur auftritt="faellt" hoehe={360} groesse={128} mimik="froh" funken /></View>
        <Text accessibilityRole="header" style={[T.gross, { fontSize: 30, lineHeight: 38, textAlign: 'center' }]}>{titel}</Text>
        <Animated.View style={[{ gap: 20 }, stil]}>
          {b.groschen === 0 ? <Text style={[T.neben, { textAlign: 'center' }]}>Alle {MARKE.waehrung} fürs Üben hast du für heute schon. Dein Wissen wächst trotzdem.</Text> : <View style={st.lohn} accessible accessibilityLabel={`${b.groschen} ${MARKE.waehrung} verdient`}><MiniMuenze groesse={26} /><Text style={T.titel}>+{b.groschen} {MARKE.waehrung}</Text></View>}
          {scheineNeu > 0 && <View style={{ alignItems: 'center', gap: 6, marginTop: -8 }}><View style={st.lohn} accessible accessibilityLabel={`${scheineNeu} ${scheineNeu === 1 ? 'Schein' : 'Scheine'} verdient`}><MiniSchein groesse={24} /><Text style={T.titel}>+{scheineNeu} {scheineNeu === 1 ? 'Schein' : 'Scheine'}</Text></View>{anfang ? null : <Text style={[T.neben, { textAlign: 'center' }]}>{gruende[0] ? 'Ein Viertel ist geschafft. ' : ''}{gruende[1] ? `${SCHEINE.tage} Lerntage in einer Woche. ` : ''}Damit baust du deinen Bahnhof aus.</Text>}</View>}
          {haus && <Text style={[T.neben, { textAlign: 'center' }]}>{danach(stand.frische[haus])}</Text>}
          {anfang && <ErsterTag stand={stand} gross />}
          {!l && b.groschen >= LOHN_FEST.bonus && <Text style={[T.neben, { textAlign: 'center', marginTop: -10 }]}>{LOHN_FEST.bonus} davon für die erste Übungsrunde heute.</Text>}
          {ersteHeute && stand.flamme.reihe > 0 && (
            <View style={st.neu} accessible accessibilityLabel={`Deine Flamme brennt: ${stand.flamme.reihe} ${stand.flamme.reihe === 1 ? 'Lerntag' : 'Lerntage'}`}>
              <Flamme reihe={stand.flamme.reihe} groesse={56} gesicht={false} /><View style={{ flex: 1 }}><Text style={T.klein}>{stand.flamme.reihe === 1 ? (stand.flamme.tage === 1 ? 'Neu' : 'Neue Flamme') : 'Deine Flamme'}</Text><Text style={T.titel}>{stand.flamme.reihe === 1 ? 'Deine Flamme brennt.' : `${stand.flamme.reihe} Lerntage`}</Text><Text style={[T.neben, { marginTop: 2 }]}>{WACHSTUM.includes(stand.flamme.reihe) ? 'Sie ist gerade gewachsen.' : 'Ein Tag Pause ist immer drin.'}</Text></View>
            </View>
          )}
          {abzeichen.map((e) => (
            <View key={e.id} style={st.neu} accessible accessibilityLabel={`Neues Abzeichen: ${e.name}. ${e.text}`}>
              <Abzeichen e={e} groesse={68} /><View style={{ flex: 1 }}><Text style={T.klein}>Neues Abzeichen</Text><Text style={T.titel}>{e.name}</Text><Text style={[T.neben, { marginTop: 3 }]}>{e.text}</Text></View>
            </View>
          ))}
          {/* Am Anfang zählt nur ein Ziel. Die Sonderaufgabe wartet im Profil. */}
          {neueAufgaben.length > 0 && !anfang && <View style={st.neu} accessible accessibilityLabel={`Neue Sonderaufgabe: ${neueAufgaben.map((e) => e.name).join(', ')}`}>
            <Abzeichen e={neueAufgaben.at(-1)!} groesse={60} offen /><View style={{ flex: 1 }}><Text style={T.klein}>{neueAufgaben.length === 1 ? 'Neue Sonderaufgabe' : `${neueAufgaben.length} neue Sonderaufgaben`}</Text><Text style={T.titel}>{neueAufgaben.at(-1)!.name}</Text><Text style={[T.neben, { marginTop: 3 }]}>Im Profil unter Abzeichen.</Text></View>
          </View>}
          {l && modus === 'lektion' && <View style={{ backgroundColor: F.feld, borderRadius: 16, padding: 20, gap: 10 }}><Text style={T.fett}>Das weißt du jetzt</Text>{l.gelernt.map((t) => <Text key={t} style={[T.text, { fontSize: 18, lineHeight: 25 }]}>{t}</Text>)}<Tipp role="link" onPress={() => router.push({ pathname: '/spickzettel', params: { haus: b.gebaeude?.id } })} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Text style={[T.fett, { fontSize: 16, color: F.blauText }]}>Dein Spickzettel dazu</Text></Tipp></View>}
          <Text style={[T.klein, { textAlign: 'center' }]}>{MARKE.waehrung} gibt es nur in der App. Sie haben keinen echten Geldwert.</Text>
          {erinnern && !anfang && abzeichen.length === 0 && (
            <View style={[st.neu, { flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}>
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}><Zeichen name="glocke" groesse={28} /><View style={{ flex: 1 }}><Text style={T.fett}>Soll ich dich mal erinnern?</Text><Text style={T.neben}>Nur wenn du willst, zu deiner Uhrzeit.</Text></View></View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Knopf art="leise" text="Nein danke" onPress={() => { setErinnern(false); tu({ t: 'erinnerung' }); }} style={{ flex: 1 }} />
                <Knopf art="blau" text="Uhrzeit" onPress={() => { setErinnern(false); tu({ t: 'erinnerung' }); router.push('/erinnerung'); }} style={{ flex: 1 }} />
              </View>
            </View>
          )}
        </Animated.View>
      </ScrollView>
      <View style={[st.fuss, { paddingBottom: Math.max(r.bottom, 18) }]}><Knopf text={!waechst ? 'Zurück zur Stadt' : b.alt === 0 ? `${b.gebaeude?.name} bauen` : `${b.gebaeude?.name} ausbauen`} onPress={fertig} /></View>
    </View>
  );
}
const st = stil((F) => ({
  neu: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.feld, borderRadius: 16, padding: 18 },
  leiste: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingBottom: 6, flexDirection: 'row', alignItems: 'center', gap: 12 },
  fuss: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingTop: 10 },
  urteil: { position: 'absolute', bottom: 0, width: '100%', maxWidth: BREITE, borderTopLeftRadius: 24, borderTopRightRadius: 24, paddingHorizontal: 22, paddingTop: 26, gap: 14 },
  loesung: { backgroundColor: F.weiss, borderRadius: 16, paddingHorizontal: 16, paddingVertical: 13, marginTop: 4 },
  sitzt: { position: 'absolute', right: 26 },
  lohn: { alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: F.feld, borderRadius: 28, paddingHorizontal: 22, height: 56 },
}));
