import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedReaction, useAnimatedRef, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { Zeichnung } from '@/city/Bild';
import { useNacht } from '@/city/useNacht';
import { bahnhofBox, zeichneBahnhof } from '@/city/zeichnen';
import { bahnhofBau, type BahnhofBau } from '@/state/bahnhof';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { AvatarFigur } from '@/ui/Avatar';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, stil, T } from '@/ui/theme';
import type { AvatarBau, Karte } from './typen';

const HOCH = 286, GLEISBETT = 46, ZUG_B = 176, ZUG_H = 84;
/** Tag und Nacht: Himmel, Hügel hinten, Wiese, Schotter, Schwelle, Schiene. */
const LAND = [['#DDF0FF', '#BFE6CC', '#A5DDB8', '#D5DBDF', '#A5835F', '#6D7882'], ['#14224A', '#17402F', '#1C4D37', '#2C3441', '#5D4A38', '#8D98A5']] as const;
const KLECKSE = [0, 1, 2, 3, 4, 5, 6];

/**
 * Der Bahnhof als Strecke zum Durchscrollen: vorn der eigene Bahnhof, danach ein Dorf je Nachbar, am Ende ein freier Halt.
 * Der Zug mit der eigenen Münze bleibt in der Mitte, die Landschaft zieht vorbei. ab: Der Zug fährt los und meldet sich, wenn er weg ist.
 */
export function Gleis({ bau, ich, halte, wahl, onWahl, onTipp, ab, onWeg }: { /** Der eigene Bahnhof. */ bau: BahnhofBau; ich: AvatarBau; halte: Karte[]; wahl: number; onWahl: (i: number) => void; /** Der Halt in der Mitte wurde angetippt. */ onTipp: () => void; ab: boolean; onWeg: () => void }) {
  useThema();
  // Wie die Stadt richtet sich die Strecke nach der Uhr, nicht nach dem Aussehen der App.
  const dunkel = useNacht(), { width } = useWindowDimensions(), breit = Math.min(width, 620), ruhig = useRuhig(), g = useGefuehl(), land = LAND[Number(dunkel)];
  const zelle = Math.round(Math.min(210, breit * 0.52)), rand = (breit - zelle) / 2, letzter = halte.length + 1;
  const rolle = useAnimatedRef<Animated.ScrollView>(), x = useSharedValue(wahl * zelle), los = useSharedValue(0), wippt = useSharedValue(0), jetzt = useRef(wahl), [start] = useState(wahl);
  const beimScrollen = useAnimatedScrollHandler((e) => { x.set(e.contentOffset.x); });
  const neueMitte = useCallback((i: number) => { if (i === jetzt.current) return; jetzt.current = i; g.tipp(); onWahl(i); }, [g, onWahl]);
  useAnimatedReaction(() => Math.min(letzter, Math.max(0, Math.round(x.get() / zelle))), (n, vorher) => { if (vorher !== null && n !== vorher) scheduleOnRN(neueMitte, n); }, [zelle, letzter, neueMitte]);
  useEffect(() => { const t = setTimeout(() => rolle.current?.scrollTo({ x: start * zelle, animated: false }), 0); return () => clearTimeout(t); }, [rolle, start, zelle]);
  // Von außen gewählt, zum Beispiel über den Knopf: Der Zug fährt hin.
  useEffect(() => { if (wahl === jetzt.current) return; rolle.current?.scrollTo({ x: wahl * zelle, animated: !ruhig }); }, [wahl, zelle, ruhig, rolle]);
  useEffect(() => { if (ruhig) return; wippt.set(withRepeat(withSequence(withTiming(-1.5, { duration: 700 }), withTiming(0, { duration: 700 })), -1)); return () => cancelAnimation(wippt); }, [ruhig, wippt]);
  useEffect(() => {
    if (!ab) { los.set(0); return; }
    if (ruhig) { onWeg(); return; }
    los.set(withTiming(1, { duration: 750, easing: Easing.in(Easing.quad) }));
    const t = setTimeout(onWeg, 760); return () => clearTimeout(t);
  }, [ab, ruhig, onWeg, los]);
  const zug = useAnimatedStyle(() => ({ transform: [{ translateX: los.get() * breit }, { translateY: wippt.get() }] }));
  const schwellen = useAnimatedStyle(() => ({ transform: [{ translateX: -(((x.get() % 24) + 24) % 24) }] }));
  const huegel = useAnimatedStyle(() => ({ transform: [{ translateX: -x.get() * 0.25 }] }));
  return (
    <View style={{ width: breit, height: HOCH, backgroundColor: land[0], overflow: 'hidden' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: -60, bottom: GLEISBETT + 44, width: breit + 1200, height: 90 }, huegel]}>
        <Svg width={breit + 1200} height={90}>{KLECKSE.map((i) => <Circle key={i} cx={i * 250 + 70} cy={150 - (i % 3) * 14} r={130} fill={land[1]} />)}</Svg>
      </Animated.View>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: GLEISBETT + 66, backgroundColor: land[2] }} />
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 10, height: 26, backgroundColor: land[3] }} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: 13, width: breit + 48 }, schwellen]}>
        <Svg width={breit + 48} height={20}>{Array.from({ length: Math.ceil(breit / 24) + 2 }, (_, i) => <Rect key={i} x={i * 24 + 4} y={5} width={12} height={15} rx={2} fill={land[4]} />)}<Rect x={0} y={6} width={breit + 48} height={4} fill={land[5]} /></Svg>
      </Animated.View>
      <Animated.ScrollView ref={rolle} testID="gleis" horizontal showsHorizontalScrollIndicator={false} onScroll={beimScrollen} scrollEventThrottle={16} snapToInterval={zelle} decelerationRate="fast" contentOffset={{ x: start * zelle, y: 0 }}
        contentContainerStyle={{ paddingHorizontal: rand }} style={{ width: breit, height: HOCH }}>
        {Array.from({ length: letzter + 1 }, (_, i) => <Halt key={halte[i - 1]?.id ?? i} p={halte[i - 1]} bau={i === 0 ? bau : undefined} zuhause={i === 0} zelle={zelle} dunkel={dunkel} onPress={() => { if (i === wahl) onTipp(); else rolle.current?.scrollTo({ x: i * zelle, animated: !ruhig }); }} />)}
      </Animated.ScrollView>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: (breit - ZUG_B) / 2, bottom: 25, width: ZUG_B, height: ZUG_H }, zug]}><Lok ich={ich} b={bau.zug} /></Animated.View>
    </View>
  );
}
const Halt = memo(function Halt({ p, bau, zuhause, zelle, dunkel, onPress }: { p?: Karte; bau?: BahnhofBau; zuhause: boolean; zelle: number; dunkel: boolean; onPress: () => void }) {
  // Jeder Bahnhof sieht so aus, wie ihn die Person gebaut hat. Ist die Stadt nicht freigegeben, steht dort ein Haltepunkt.
  const b = bau ?? (p ? bahnhofBau(p.bahnhof?.stufe ?? 1, p.bahnhof?.teile ?? [], p.bahnhof?.geschenke) : undefined), bild = b ? zeichneBahnhof(b, [0, 0]) : [];
  const name = zuhause ? 'Zuhause' : p ? `@${p.username}` : 'Freier Halt';
  return (
    <Tipp onPress={onPress} label={zuhause ? 'Dein Bahnhof' : p ? `Dorf von ${p.username}` : 'Nachbarn hinzufügen'} style={{ width: zelle, height: HOCH, alignItems: 'center' }}>
      <View style={[st.schild, dunkel && { backgroundColor: '#1B2A5C' }]}><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[T.fett, { fontSize: 15, color: dunkel ? '#ffffff' : '#111318', maxWidth: zelle - 44 }]}>{name}</Text></View>
      <View style={{ position: 'absolute', bottom: GLEISBETT + 8, width: zelle - 8, height: 184 }}>
        {bild.length > 0 ? <Zeichnung flaechen={bild} nacht={dunkel} box={bahnhofBox(b?.stufe ?? 1, true, !!b?.geschenke?.length)} /> : <View style={st.frei}><Zeichen name="plus" groesse={34} farbe={dunkel ? '#ffffff' : '#111318'} /></View>}
      </View>
      {p && <View style={{ position: 'absolute', bottom: GLEISBETT + 40, left: zelle / 2 + 48 }}><AvatarFigur a={p.avatar} groesse={44} /></View>}
    </Tipp>
  );
});
/** Die eigene Lok, von der Seite. Vorn schaut die eigene Münze heraus. */
function Lok({ ich, b }: { ich: AvatarBau; b: string }) {
  // Die Züge für Scheine haben eigene Farben, der Schwebezug dazu Licht statt Räder.
  const schwebt = b === 'magnet', [wand, dach, strich, glas] = b === 'licht' ? ['#2B3557', '#FF5CB8', '#2EE6FF', '#9DB0EA'] : schwebt ? ['#FFFFFF', '#BCDCDB', '#39E6CF', '#274A63'] : [b, '#FFFFFF', '#FFC800', '#DFE9FF'];
  return (
    <View style={{ width: ZUG_B, height: ZUG_H }}>
      <View style={{ position: 'absolute', left: 113, top: 10 }}><AvatarFigur a={ich} groesse={40} /></View>
      <Svg width={ZUG_B} height={ZUG_H} viewBox="0 0 176 84" style={{ position: 'absolute' }}>
        <Path d="M4 30 Q4 24 10 24 H80 Q86 24 86 30 V68 H4 Z" fill={wand} /><Rect x={2} y={20} width={86} height={7} rx={3.5} fill={dach} />
        {[13, 37, 61].map((x) => <Rect key={x} x={x} y={33} width={17} height={16} rx={4} fill={glas} />)}
        <Rect x={84} y={60} width={12} height={5} fill="#3A424D" />
        <Path d="M94 48 H146 Q168 48 172 64 V68 H94 Z" fill={wand} /><Path d="M94 24 H102 V50 H94 Z" fill={wand} /><Rect x={90} y={18} width={18} height={7} rx={3.5} fill={dach} />
        <Rect x={4} y={55} width={82} height={5} fill={strich} /><Rect x={94} y={55} width={74} height={5} fill={strich} /><Circle cx={165} cy={63} r={4} fill="#FFF3C9" />
        {schwebt ? <><Rect x={8} y={70} width={74} height={5} rx={2.5} fill={strich} /><Rect x={98} y={70} width={68} height={5} rx={2.5} fill={strich} /></> : <>{[20, 68, 110, 150].map((x) => <Circle key={x} cx={x} cy={71} r={10} fill="#1B2027" />)}{[20, 68, 110, 150].map((x) => <Circle key={x} cx={x} cy={71} r={4} fill="#C6D2DA" />)}</>}
      </Svg>
    </View>
  );
}
const st = stil(() => ({
  schild: { marginTop: 16, minHeight: 32, justifyContent: 'center', borderRadius: 10, paddingHorizontal: 12, backgroundColor: '#ffffff' },
  frei: { alignSelf: 'center', marginTop: 40, width: 78, height: 78, borderRadius: 20, borderWidth: 2.5, borderStyle: 'dashed', borderColor: F.rand, alignItems: 'center', justifyContent: 'center' },
}));
