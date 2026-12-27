import { useEffect, useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import { GEBAEUDE, VIERTEL } from '@/content';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { Figur } from './Figur';
import { useThema } from './Thema';
import { F, FARBE } from './theme';

const HOCH = 116, MUENZE = 32, LUFT = 10, SPALT = 2.5;
/** Höhe je Stufe. Die kleine Abweichung macht aus Balken eine Skyline, die Stufen bleiben klar getrennt. */
const hoehe = (stufe: number, i: number) => [11, 42, 72, 102][stufe] + (stufe ? ((i * 7) % 5) * 3 : 0);
export const STUFENWORT = ['Noch nicht gebaut', 'Lektion geschafft', 'Wiederholung geschafft', 'Ganz ausgebaut'];

/** Alle Gebäude als Skyline. Mit dem Finger darüberwischen: Groschen springt von Dach zu Dach. */
export function Skyline({ stufen, wahl, onWahl }: { stufen: Record<string, number>; wahl?: number; onWahl: (i?: number) => void }) {
  useThema();
  const [breite, setBreite] = useState(0), g = useGefuehl(), ruhig = useRuhig();
  const griff = useRef<{ links: number; vorher?: number; bewegt: boolean }>({ links: 0, bewegt: false });
  const orte = useMemo(() => {
    const b = Math.max(1, (breite - (VIERTEL.length - 1) * LUFT - (GEBAEUDE.length - VIERTEL.length) * SPALT) / GEBAEUDE.length);
    return GEBAEUDE.map((h, i) => { const davor = VIERTEL.indexOf(h.viertel); return { x: i * b + (i - davor) * SPALT + davor * LUFT, b }; });
  }, [breite]);
  const stufe = (i: number) => stufen[GEBAEUDE[i].id] ?? 0;
  const letztes = GEBAEUDE.reduce((n, _, i) => (stufe(i) > 0 ? i : n), 0), steht = wahl ?? letztes;
  const nimm = (pageX: number) => {
    const x = pageX - griff.current.links;
    let n = 0;
    orte.forEach((o, i) => { if (Math.abs(o.x + o.b / 2 - x) < Math.abs(orte[n].x + o.b / 2 - x)) n = i; });
    if (n !== wahl) { onWahl(n); g.tipp(); }
    return n;
  };
  const schritt = (d: number) => onWahl(Math.min(GEBAEUDE.length - 1, Math.max(0, wahl === undefined ? letztes : wahl + d)));

  const zielX = orte[steht].x + orte[steht].b / 2 - MUENZE / 2, zielY = hoehe(stufe(steht), steht) - 1;
  const x = useSharedValue(0), y = useSharedValue(0), da = useRef(false);
  useEffect(() => {
    if (!breite) return;
    if (ruhig || !da.current) { x.set(zielX); y.set(zielY); da.current = true; return; }
    x.set(withSpring(zielX, { damping: 20, stiffness: 320, mass: 1 }));
    y.set(withSpring(zielY, { damping: 13, stiffness: 300, mass: 1 }));
  }, [zielX, zielY, breite, ruhig, x, y]);
  const muenze = useAnimatedStyle(() => ({ transform: [{ translateX: x.get() }, { translateY: -y.get() }] }));

  const name = GEBAEUDE[steht];
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel="Deine Gebäude" accessibilityHint="Nach oben oder unten wischen, um ein Gebäude zu wählen"
      accessibilityValue={{ text: wahl === undefined ? 'Keins gewählt' : `${name.name}, ${STUFENWORT[stufe(steht)]}` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={(e) => schritt(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      onLayout={(e) => setBreite(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
      // Hoch und runter gehört der Seite, nur seitlich wird gewählt.
      onResponderTerminationRequest={() => true} {...{ onShouldBlockNativeResponder: () => false }}
      onResponderGrant={(e) => { griff.current = { links: e.nativeEvent.pageX - e.nativeEvent.locationX, vorher: wahl, bewegt: false }; nimm(e.nativeEvent.pageX); }}
      onResponderMove={(e) => { if (nimm(e.nativeEvent.pageX) !== griff.current.vorher) griff.current.bewegt = true; }}
      onResponderRelease={(e) => { if (nimm(e.nativeEvent.pageX) === griff.current.vorher && !griff.current.bewegt) onWahl(undefined); }}
      style={{ height: HOCH + MUENZE + 4, justifyContent: 'flex-end' }}>
      {breite > 0 && <View pointerEvents="none" style={{ height: HOCH }}>
        {VIERTEL.map((v, k) => <Block key={v.id} k={k} ruhig={ruhig}>
          {GEBAEUDE.map((h, i) => (h.viertel.id !== v.id ? null : (
            <View key={h.id} style={{ position: 'absolute', bottom: 0, left: orte[i].x, width: orte[i].b, height: hoehe(stufe(i), i), borderTopLeftRadius: orte[i].b / 2, borderTopRightRadius: orte[i].b / 2, borderBottomLeftRadius: 2, borderBottomRightRadius: 2,
              backgroundColor: stufe(i) ? FARBE[h.farbe] : wahl === i ? F.rand : F.matt, opacity: wahl === undefined || wahl === i ? 1 : 0.3 }} />
          )))}
        </Block>)}
      </View>}
      {breite > 0 && <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, bottom: 0 }, muenze]}><Figur groesse={MUENZE} mimik={wahl === undefined ? 'neutral' : stufe(steht) ? 'froh' : 'denkt'} schatten={false} /></Animated.View>}
    </View>
  );
}
/** Ein Viertel wächst beim Öffnen kurz aus dem Boden, eins nach dem anderen. */
function Block({ k, ruhig, children }: { k: number; ruhig: boolean; children: React.ReactNode }) {
  const auf = useSharedValue(ruhig ? 1 : 0);
  useEffect(() => { auf.set(ruhig ? 1 : withDelay(120 + k * 45, withTiming(1, { duration: 420, easing: Easing.out(Easing.back(1.4)) }))); }, [auf, k, ruhig]);
  const stil = useAnimatedStyle(() => ({ transform: [{ scaleY: auf.get() }] }));
  return <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, transformOrigin: 'bottom' }, stil]}>{children}</Animated.View>;
}
