import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Zeichnung } from '@/city/Bild';
import { HOECHSTES, zeichneMitDach, zeichneRand } from '@/city/haus';
import { ortVon } from '@/city/zeichnen';
import { GEBAEUDE, VIERTEL } from '@/content';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { Tipp } from './Bausteine';
import type { Bewohner } from '@/content/typen';
import { Figur } from './Figur';
import { PersonKlein } from './Person';
import { useThema } from './Thema';
import { F, stil } from './theme';

const MUENZE = 40, WIESE = 52, STRASSE = 26;
/** Ausschnitt um ein Gebäude in Weltpunkten: halbe Breite und Platz unter dem Fuß. Fahnen ragen übers Dach, deshalb oben Luft. */
const HALB = 72, UNTEN = 16, OBEN = 40;
/** Straße, Bordstein und Mittelstreifen, hell und dunkel. */
const ASPHALT = [['#DCE4E9', '#F4F8FA', '#FFFFFF'], ['#232B38', '#3A4454', '#566274']] as const;
export const STUFENWORT = ['Noch nicht gebaut', 'Lektion geschafft', 'Wiederholung geschafft', 'Ganz ausgebaut'];
const viertelVon = (i: number) => VIERTEL.indexOf(GEBAEUDE[i].viertel);

/**
 * Die eigenen Gebäude als Straße zum Durchscrollen, dieselben Zeichnungen wie in der Stadt.
 * In der Mitte steht Groschen und hüpft beim Scrollen von Dach zu Dach. wahl: Nummer des Gebäudes in der Mitte, undefined solange noch niemand gescrollt hat.
 */
export function Skyline({ leute, stufen, deko, wahl, onWahl, onOeffnen }: { /** Wer gerade vor welchem Haus steht. */ leute: Record<string, Bewohner>; stufen: Record<string, number>; deko: string[]; wahl?: number; onWahl: (i: number) => void; onOeffnen: (i: number) => void }) {
  const dunkel = useThema(), { width } = useWindowDimensions(), g = useGefuehl(), ruhig = useRuhig();
  const m = Math.min(1.5, width / 250), zelle = Math.round(76 * m), rand = (width - zelle) / 2, haus = HOECHSTES * m, hoch = Math.round(haus + WIESE + MUENZE);
  const stufe = (i: number) => stufen[GEBAEUDE[i].id] ?? 0;
  // Los geht es beim Gebäude, das am weitesten hinten schon steht.
  const [start] = useState(() => GEBAEUDE.reduce((n, _, i) => (stufe(i) > 0 ? i : n), 0));
  const mitte = wahl ?? start;
  const rolle = useAnimatedRef<Animated.ScrollView>(), x = useSharedValue(start * zelle), bereit = useRef(false);
  const beimScrollen = useAnimatedScrollHandler((e) => { x.set(e.contentOffset.x); });
  const hin = (i: number, sanft = !ruhig) => rolle.current?.scrollTo({ x: i * zelle, animated: sanft });

  // Nur die Häuser in der Nähe werden sofort gezeichnet, der Rest gleich danach. So geht die Seite ohne Ruckeln auf.
  const [weite, setWeite] = useState(3);
  useEffect(() => { if (weite >= GEBAEUDE.length) return; const t = setTimeout(() => setWeite(weite + 4), weite === 3 ? 500 : 60); return () => clearTimeout(t); }, [weite]);

  const jetzt = useRef(start);
  const neueMitte = useCallback((i: number) => {
    if (!bereit.current || i === jetzt.current) return;
    jetzt.current = i; g.tipp(); onWahl(i);
  }, [g, onWahl]);
  const letztes = GEBAEUDE.length - 1;
  useAnimatedReaction(() => Math.min(letztes, Math.max(0, Math.round(x.get() / zelle))), (n, vorher) => { if (vorher !== null && n !== vorher) scheduleOnRN(neueMitte, n); }, [zelle, neueMitte]);
  useEffect(() => { const t = setTimeout(() => { hin(start, false); setTimeout(() => { bereit.current = true; }, 80); }, 0); return () => clearTimeout(t); }, [zelle]); // eslint-disable-line react-hooks/exhaustive-deps

  const daecher = useMemo(() => GEBAEUDE.map((h) => { const s = stufen[h.id] ?? 0, o = ortVon(viertelVon(GEBAEUDE.indexOf(h)), h, s); return (o.fuss - o.y + o.hoehe + (s >= 3 ? 8 : 0)) * m; }), [stufen, m]);
  const muenze = useAnimatedStyle(() => {
    const p = Math.min(letztes, Math.max(0, x.get() / zelle)), i = Math.floor(p), t = p - i;
    const y = daecher[i] + (daecher[Math.min(letztes, i + 1)] - daecher[i]) * t;
    return { transform: [{ translateY: -y - (ruhig ? 0 : Math.sin(Math.PI * t) * 24) }, { rotate: `${ruhig ? 0 : Math.sin(2 * Math.PI * t) * 14}deg` }] };
  });
  return (
    <View>
      <View style={{ width, height: hoch }}>
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: WIESE + 20 * m, backgroundColor: F.gruenHell }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: STRASSE, backgroundColor: ASPHALT[Number(dunkel)][0], borderTopWidth: 5, borderColor: ASPHALT[Number(dunkel)][1] }} />
        <Animated.ScrollView ref={rolle} horizontal showsHorizontalScrollIndicator={false} onScroll={beimScrollen} scrollEventThrottle={16} snapToInterval={zelle} decelerationRate="fast"
          contentOffset={{ x: start * zelle, y: 0 }} contentContainerStyle={{ paddingHorizontal: rand }} style={{ width, height: hoch }}>
          {GEBAEUDE.map((h, i) => (
            <Haus key={h.id} wer={leute[h.id]} i={i} stufe={stufe(i)} deko={deko} da={Math.abs(i - start) <= weite} x={x} zelle={zelle} m={m} hoch={hoch} dunkel={dunkel}
              onPress={() => { if (i === mitte) { if (wahl === undefined) onWahl(i); else onOeffnen(i); } else hin(i); }} />
          ))}
        </Animated.ScrollView>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (width - MUENZE) / 2, bottom: WIESE - 5 }, muenze]}><Figur groesse={MUENZE} mimik={stufe(mitte) ? 'froh' : 'denkt'} schatten={false} /></Animated.View>
      </View>
      <View style={st.viertel}>
        {VIERTEL.map((v, k) => {
          const steht = v.gebaeude.filter((x) => (stufen[x.id] ?? 0) > 0).length, hier = viertelVon(mitte) === k;
          return (
            <View key={v.id} style={{ flex: 1 }}><Tipp onPress={() => hin(GEBAEUDE.indexOf(GEBAEUDE.find((x) => x.viertel === v)!))} state={{ selected: hier }} label={`Zu ${v.name}, ${steht} von ${v.gebaeude.length} Gebäuden stehen`} style={{ height: 44, justifyContent: 'center' }}>
              <View style={{ height: hier ? 12 : 7, borderRadius: 6, backgroundColor: hier ? F.matt : F.linie, overflow: 'hidden' }}><View style={{ height: 12, width: `${(steht / v.gebaeude.length) * 100}%`, backgroundColor: F.gruen }} /></View>
            </Tipp></View>
          );
        })}
      </View>
    </View>
  );
}
/** Je näher an der Mitte, desto größer. Im dunklen Aussehen brennt in gebauten Häusern Licht. */
const Haus = memo(function Haus({ wer, i, stufe, deko, da, x, zelle, m, hoch, dunkel, onPress }: { wer?: Bewohner; i: number; stufe: number; deko: string[]; da: boolean; x: SharedValue<number>; zelle: number; m: number; hoch: number; dunkel: boolean; onPress: () => void }) {
  const h = GEBAEUDE[i], k = viertelVon(i), o = ortVon(k, h, stufe);
  const flaechen = useMemo(() => { if (!da) return []; const r = zeichneRand(k, h, i); return [...r.hinten, ...zeichneMitDach(k, h, stufe, deko), ...r.vorn]; }, [da, k, h, i, stufe, deko]);
  const hoehe = HOECHSTES + OBEN + UNTEN, box = useMemo(() => [o.x - HALB, o.fuss + UNTEN - hoehe, 2 * HALB, hoehe] as const, [o.x, o.fuss, hoehe]);
  const nah = useAnimatedStyle(() => { const d = Math.abs(x.get() / zelle - i); return { transform: [{ scale: interpolate(d, [0, 1], [1, 0.8], Extrapolation.CLAMP) }] }; });
  return (
    <Tipp onPress={onPress} label={`${h.name}, ${STUFENWORT[stufe]}`} style={{ width: zelle, height: hoch }}>
      <View style={{ position: 'absolute', left: zelle * 0.3, bottom: 9, width: zelle * 0.4, height: 3, borderRadius: 2, backgroundColor: ASPHALT[Number(dunkel)][2] }} />
      <Animated.View style={[{ position: 'absolute', left: zelle / 2 - HALB * m, bottom: WIESE - UNTEN * m, width: 2 * HALB * m, height: hoehe * m, transformOrigin: 'bottom' }, nah]}>
        {da && <Zeichnung flaechen={flaechen} nacht={dunkel} box={box} />}
        {da && wer && <View pointerEvents="none" style={{ position: 'absolute', bottom: 5 * m, left: (HALB + (i % 2 ? 6 : -21)) * m }}><PersonKlein b={wer} hoehe={29 * m} nacht={dunkel} froh /></View>}
      </Animated.View>
    </Tipp>
  );
});
const st = stil(() => ({ viertel: { flexDirection: 'row', gap: 6, paddingHorizontal: 22, marginTop: 6 } }));
