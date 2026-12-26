import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Stadt, type Auswahl } from '@/city/Stadt';
import { mitte, ortVon, WELT } from '@/city/zeichnen';
import { MARKE } from '@/config/marke';
import { gebaeude, lektion, SPIELBAR, VIERTEL } from '@/content';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { useStand, type Modus } from '@/state/stand';
import { Knopf, MiniMuenze, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { BREITE, F, T } from '@/ui/theme';

const lerne = (id: string, modus: Modus) => router.push({ pathname: '/lektion/[id]', params: { id, modus } });

export default function StadtSeite() {
  const { stand } = useStand(), g = useGefuehl(), ruhig = useRuhig(), r = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const p = useLocalSearchParams<{ neu?: string; alt?: string }>();
  const neu = useMemo(() => (p.neu ? { id: p.neu, alt: Number(p.alt ?? 0) } : undefined), [p.neu, p.alt]);
  const [gewaehlt, setWahl] = useState<Auswahl>();
  const wahl = neu ? undefined : gewaehlt;
  const [frisch, setFrisch] = useState<string>();
  const [blatt, setBlatt] = useState(200);
  const rolle = useRef<ComponentRef<typeof ScrollView>>(null);
  const breite = Math.min(width, 900), m = breite / WELT.b;

  const kopf = r.top + 108;
  // Vorne liegt der Anfang: Die Karte startet so, dass die ersten Viertel über dem Blatt stehen.
  const zeige = useCallback((weltY: number, sanft: boolean) => {
    const frei = height - blatt - kopf;
    const y = weltY * m - 34 - frei * 0.66;
    rolle.current?.scrollTo({ y: Math.max(0, y), animated: sanft && !ruhig });
  }, [m, kopf, height, blatt, ruhig]);

  const start = useRef(false);
  useEffect(() => { if (neu) g.bau(); }, [neu]); // eslint-disable-line react-hooks/exhaustive-deps
  // Das gewählte oder gerade gebaute Gebäude soll nie hinter dem Blatt liegen.
  const ziel = neu?.id ?? wahl?.gebaeude, vWahl = wahl?.viertel;
  useEffect(() => {
    const k = VIERTEL.findIndex((v) => (ziel ? v.gebaeude.some((x) => x.id === ziel) : v.id === vWahl));
    if (k < 0) return;
    const x = VIERTEL[k].gebaeude.find((y) => y.id === ziel);
    zeige(x ? ortVon(k, x).fuss + 14 : mitte(k)[1] + 30, true);
  }, [ziel, vWahl, zeige]);
  const gebaut = useCallback(() => {
    if (!neu) return;
    const v = gebaeude(neu.id)?.viertel.id;
    if (v) setWahl({ viertel: v, gebaeude: neu.id });
    setFrisch(neu.id);
    router.setParams({ neu: undefined, alt: undefined });
  }, [neu]);

  const aktuell = VIERTEL.find((v) => v.id === (wahl?.viertel ?? SPIELBAR[0].viertel.id))!;
  const steht = aktuell.gebaeude.filter((x) => (stand.stufen[x.id] ?? 0) > 0).length;
  const unter = aktuell.status === 'ausblick' ? aktuell.thema : `${steht} von ${aktuell.gebaeude.length} Gebäuden ${steht === 1 ? 'steht' : 'stehen'}`;

  return (
    <View style={{ flex: 1, backgroundColor: F.wiese }}>
      <ScrollView ref={rolle} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: kopf - 34, paddingBottom: Math.max(0, blatt - 30), alignItems: 'center' }}
        onLayout={() => { if (!start.current) { start.current = true; zeige(mitte(1)[1], false); } }}>
        <View style={{ width: breite, height: WELT.h * m, overflow: 'visible' }}>
          <Stadt stand={stand} breite={breite} auswahl={wahl} onWahl={(a) => { g.tipp(); setFrisch(undefined); setWahl(a); }} neu={neu} onGebaut={gebaut} />
        </View>
      </ScrollView>

      <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, height: kopf + 46 }}>
        <Svg width="100%" height="100%"><Defs><LinearGradient id="nebel" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#fff" /><Stop offset="0.68" stopColor="#fff" /><Stop offset="1" stopColor="#fff" stopOpacity="0" /></LinearGradient></Defs><Rect width="100%" height="100%" fill="url(#nebel)" /></Svg>
      </View>
      <View style={{ position: 'absolute', top: r.top + 14, left: 0, right: 0, alignItems: 'center' }} pointerEvents="box-none">
        <View style={st.kopf} pointerEvents="box-none">
          <View style={{ flex: 1 }}><Text accessibilityRole="header" maxFontSizeMultiplier={1.2} numberOfLines={1} adjustsFontSizeToFit style={[T.gross, { fontSize: width < 360 ? 21 : aktuell.name.length > 13 ? 25 : 30, lineHeight: 40 }]}>{aktuell.name}</Text><Text maxFontSizeMultiplier={1.2} style={T.neben}>{unter}</Text></View>
          <Tipp onPress={() => router.push('/deko')} label={`${stand.groschen} ${MARKE.waehrung}. Deko ansehen`} style={st.kasse}><MiniMuenze /><Text maxFontSizeMultiplier={1.2} style={T.fett}>{stand.groschen}</Text></Tipp>
          <RundKnopf name="regler" label="Einstellungen" onPress={() => router.push('/einstellungen')} />
        </View>
      </View>

      <View style={st.unten} pointerEvents="box-none">
        <View onLayout={(e) => setBlatt(e.nativeEvent.layout.height)} style={[st.blatt, { paddingBottom: Math.max(r.bottom, 16) + 6 }]}>
          <Animated.View key={`${wahl?.viertel}${wahl?.gebaeude}${frisch}`} entering={ruhig ? undefined : FadeInDown.duration(220)}>
            {neu ? <Baustelle name={gebaeude(neu.id)?.name ?? ''} /> : <Blatt wahl={wahl} frisch={frisch} onZu={() => setWahl(undefined)} />}
          </Animated.View>
        </View>
      </View>
    </View>
  );
}
const Baustelle = ({ name }: { name: string }) => <View style={{ minHeight: 120, justifyContent: 'center' }}><Text style={T.titel}>Hier wird gebaut.</Text><Text style={T.neben}>{name}</Text></View>;

const NACH: Record<number, { knopf: string; modus: Modus }> = {
  0: { knopf: 'Starten', modus: 'lektion' }, 1: { knopf: 'Wiederholen und aufstocken', modus: 'wiederholung' },
  2: { knopf: 'Profi-Aufgabe', modus: 'profi' }, 3: { knopf: 'Noch mal üben', modus: 'wiederholung' },
};
const FRISCH: Record<number, string> = { 1: 'Das ist jetzt deins. Es bleibt stehen.', 2: 'Ein Stockwerk mehr. Es sitzt.', 3: 'Der Groschen liegt auf dem Dach. Mehr geht nicht.' };

function Blatt({ wahl, frisch, onZu }: { wahl?: Auswahl; frisch?: string; onZu: () => void }) {
  const { stufen } = useStand().stand;
  const v = VIERTEL.find((x) => x.id === wahl?.viertel);
  if (v && !wahl?.gebaeude) return (
    <Rahmen titel={v.name} onZu={onZu}>
      {v.status === 'ausblick' ? <>
        <Text style={T.neben}>Hier geht es um {v.thema}. {v.pro ? `Dieses Viertel gehört später zu ${MARKE.pro}.` : 'Kommt nach dem Prototyp.'}</Text>
        {v.pro && <Knopf art="leise" text={`${MARKE.pro} ansehen`} onPress={() => router.push('/pro')} />}
      </> : <>
        <Text style={T.neben}>{v.gebaeude.map((x) => x.name).join(', ')}. Tippe auf ein Gebäude.</Text>
      </>}
    </Rahmen>
  );
  const x = gebaeude(wahl?.gebaeude) ?? SPIELBAR.find((y) => !(stufen[y.id] > 0));
  const l = lektion(x?.lektion);
  if (!x) { // Alles Spielbare steht schon
    const y = SPIELBAR[0], ly = lektion(y.lektion)!;
    return <Rahmen titel="Lust auf mehr?"><Text style={T.neben}>Dein {y.name} kennst du schon. Üben geht immer.</Text><Knopf text={NACH[stufen[y.id]].knopf} onPress={() => lerne(ly.id, NACH[stufen[y.id]].modus)} /></Rahmen>;
  }
  const stufe = stufen[x.id] ?? 0;
  if (!l) return <Rahmen titel={x.name} onZu={onZu}><Text style={T.neben}>Hier lernst du: {x.thema}. Diese Lektion gibt es im Prototyp noch nicht.</Text></Rahmen>;
  if (stufe === 0) return (
    <Rahmen titel={l.titel} onZu={wahl ? onZu : undefined}>
      <Text style={[T.neben, { marginTop: -4 }]}>Lektion, {l.minuten} Minuten</Text>
      <Knopf text="Starten" onPress={() => lerne(l.id, 'lektion')} />
    </Rahmen>
  );
  return (
    <Rahmen titel={frisch ? `Dein ${x.name} steht.` : x.name} onZu={onZu}>
      {frisch ? <Text style={T.neben}>{FRISCH[stufe]}</Text> : <View style={{ gap: 6 }}>{l.gelernt.map((t) => <View key={t} style={{ flexDirection: 'row', gap: 8 }}><Zeichen name="haken" groesse={22} farbe="#007A3E" /><Text style={[T.neben, { flex: 1, color: F.tinte }]}>{t}</Text></View>)}</View>}
      <Stufen stufe={stufe} />
      <Knopf text={NACH[stufe].knopf} onPress={() => lerne(l.id, NACH[stufe].modus)} />
    </Rahmen>
  );
}
function Rahmen({ titel, children, onZu }: { titel: string; children: React.ReactNode; onZu?: () => void }) {
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}><Text accessibilityRole="header" style={[T.titel, { flex: 1, paddingTop: 6 }]}>{titel}</Text>{onZu && <RundKnopf name="zu" label="Schließen" onPress={onZu} />}</View>
      {children}
    </View>
  );
}
function Stufen({ stufe }: { stufe: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={`Stufe ${stufe} von 3`}>
      {['Lektion', 'Wiederholung', 'Profi'].map((n, i) => (
        <View key={n} style={{ flex: i === 1 ? 1.3 : 1, gap: 5 }}><View style={{ height: 8, borderRadius: 4, backgroundColor: i < stufe ? F.gruen : F.linie }} /><Text maxFontSizeMultiplier={1.15} style={[T.klein, i < stufe && { color: F.tinte }]}>{n}</Text></View>
      ))}
    </View>
  );
}
const st = StyleSheet.create({
  kopf: { width: '100%', maxWidth: 620, paddingHorizontal: 20, flexDirection: 'row', alignItems: 'flex-start', gap: 8 },
  kasse: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 13, borderRadius: 22, backgroundColor: F.feld },
  unten: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' },
  blatt: { width: '100%', maxWidth: BREITE, backgroundColor: F.weiss, borderTopLeftRadius: 34, borderTopRightRadius: 34, paddingHorizontal: 22, paddingTop: 22, boxShadow: '0 -8px 30px rgba(12,60,36,0.12)' },
});
