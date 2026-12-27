import { memo, useEffect, useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { scheduleOnRN } from 'react-native-worklets';
import { DEKO, SPIELBAR, VIERTEL } from '@/content';
import type { Gebaeude } from '@/content/typen';
import { useRuhig } from '@/lib/gefuehl';
import type { Stand } from '@/state/stand';
import { BewegteFigur } from '@/ui/Figur';
import { F, FARBE, schrift } from '@/ui/theme';
import { Leute } from './Leute';
import { mitte, ortVon, vonHintenNachVorn, BAHNHOF, WELT, zeichneBahnhof, zeichneBoden, zeichneDeko, zeichneGebaeude, welt, type Flaeche } from './zeichnen';

const Bild = memo(function Bild({ flaechen }: { flaechen: Flaeche[] }) {
  return (
    <Svg style={StyleSheet.absoluteFill} width="100%" height="100%" viewBox={`0 0 ${WELT.b} ${WELT.h}`} aria-hidden>
      {flaechen.map((f, i) => <Path key={i} d={f.d} fill={f.f ?? 'none'} stroke={f.s} strokeWidth={f.sw} opacity={f.o} strokeLinejoin="round" strokeLinecap="round" />)}
    </Svg>
  );
});

const GLEISE = zeichneBahnhof();

export interface Auswahl { viertel: string; gebaeude?: string }
/** neu: Dieses Gebäude wird gerade gebaut, von Stufe `alt` auf die gespeicherte Stufe. */
export function Stadt({ stand, breite, auswahl, onWahl, neu, onGebaut, onBahnhof, anfragen = 0, zuBesuch }: {
  stand: Stand; breite: number; auswahl?: Auswahl; onWahl: (a: Auswahl) => void; neu?: { id: string; alt: number }; onGebaut?: () => void;
  /** Nur mit Konten: Ein Bahnhof am Stadtrand führt zu den Freunden. */
  onBahnhof?: () => void; anfragen?: number; /** Fremde Stadt: ohne den eigenen Groschen. */ zuBesuch?: boolean;
}) {
  const m = breite / WELT.b;
  const { stufen, deko } = stand;
  const boden = useMemo(() => zeichneBoden(Object.fromEntries(DEKO.filter((d) => d.art === 'platz' && deko.includes(d.id)).map((d) => [d.viertel, FARBE[d.farbe]]))), [deko]);
  // Drei Ebenen, damit ein neues Gebäude richtig zwischen seinen Nachbarn wächst.
  const [hinten, ziel, vorn] = useMemo(() => {
    const e: Flaeche[][] = [[], [], []];
    let n = 0;
    for (let k = VIERTEL.length - 1; k >= 0; k--) {
      const v = VIERTEL[k];
      for (const g of vonHintenNachVorn(v.gebaeude)) {
        if (g.id === neu?.id) { e[0].push(...(neu.alt === 0 ? [] : zeichneGebaeude(k, g, neu.alt))); e[1].push(...zeichneGebaeude(k, g, stufen[g.id] ?? 0)); n = 2; }
        else e[n].push(...zeichneGebaeude(k, g, stufen[g.id] ?? 0));
      }
      for (const d of DEKO.filter((x) => x.viertel === v.id && deko.includes(x.id)).sort((a, b) => a.ort[0] + a.ort[1] - b.ort[0] - b.ort[1])) e[n].push(...zeichneDeko(k, d));
    }
    return e;
  }, [stufen, deko, neu]);

  const naechstes = SPIELBAR.find((g) => (stand.angefangen ? g.lektion === stand.angefangen.lektion : !(stufen[g.id] > 0))) ?? SPIELBAR[0];
  const kf = VIERTEL.findIndex((v) => v.id === naechstes.viertel.id);
  const ruhig = useRuhig();
  const [fx, fy] = welt(mitte(kf), 1.75, 3.15);

  return (
    <View style={{ width: breite, height: WELT.h * m }}>
      <Bild flaechen={boden} />
      <Bild flaechen={hinten} />
      {neu && <Neubau key={`${neu.id}${stufen[neu.id]}`} id={neu.id} alt={neu.alt} stufe={stufen[neu.id] ?? 0} m={m} flaechen={ziel} onGebaut={onGebaut ?? (() => {})} />}
      {vorn.length > 0 && <Bild flaechen={vorn} />}
      {!ruhig && <Leute stufen={stufen} m={m} />}
      {!zuBesuch && <View pointerEvents="none" style={{ position: 'absolute', left: (fx - 21) * m, top: (fy - 38) * m }}><BewegteFigur auftritt="schwebt" groesse={42 * m} mimik={neu ? 'froh' : 'frech'} /></View>}
      {onBahnhof && <>
        <Bild flaechen={GLEISE} />
        <Pressable onPress={onBahnhof} accessibilityRole="button" accessibilityLabel={anfragen ? `Bahnhof, ${anfragen} neue Anfragen` : 'Bahnhof. Freunde besuchen'} testID="bahnhof" style={{ position: 'absolute', left: (BAHNHOF[0] - 62) * m, top: (BAHNHOF[1] - 60) * m, width: 124 * m, height: 112 * m, alignItems: 'center', justifyContent: 'flex-end' }}>
          <View style={{ minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 7, borderRadius: 16, paddingHorizontal: 10, backgroundColor: F.weiss }}>
            <Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 14.5, color: F.tinte }]}>Bahnhof</Text>{anfragen > 0 && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: F.koralle }} />}
          </View>
        </Pressable>
      </>}
      {/* Das Viertel im Seitentitel braucht kein eigenes Schild. */}
      {VIERTEL.map((v, k) => v.id !== (auswahl?.viertel ?? naechstes.viertel.id) && <Schild key={v.id} name={v.name} k={k} m={m} onPress={() => onWahl({ viertel: v.id })} />)}
      {VIERTEL.map((v, k) => vonHintenNachVorn(v.gebaeude).map((g) => <TippFlaeche key={g.id} g={g} k={k} m={m} stufe={stufen[g.id] ?? 0} aktiv={auswahl?.gebaeude === g.id} onPress={() => onWahl({ viertel: v.id, gebaeude: g.id })} />))}
    </View>
  );
}

function Schild({ name, k, m, onPress }: { name: string; k: number; m: number; onPress: () => void }) {
  const y = mitte(k)[1], rechts = k % 2 === 1;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`Viertel ${name}`} hitSlop={8}
      style={[{ position: 'absolute', top: (y + 18) * m, minHeight: 32, justifyContent: 'center', borderRadius: 16, paddingHorizontal: 10, backgroundColor: F.weiss }, rechts ? { right: 8 * m } : { left: 8 * m }]}
      ><Text maxFontSizeMultiplier={1.2} style={[schrift(600), { fontSize: 14.5, color: F.tinte }]}>{name}</Text></Pressable>
  );
}
const STUFENTEXT = ['noch nicht gebaut', 'gebaut', 'aufgestockt', 'fertig mit Groschen auf dem Dach'];
function TippFlaeche({ g, k, m, stufe, aktiv, onPress }: { g: Gebaeude; k: number; m: number; stufe: number; aktiv: boolean; onPress: () => void }) {
  const o = ortVon(k, g, stufe), h = Math.max(44, o.hoehe + 26);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${g.name}, ${STUFENTEXT[stufe]}`} testID={`gebaeude-${g.id}`}
      style={{ position: 'absolute', left: (o.x - 23) * m, width: 46 * m, top: (o.fuss - h) * m, height: h * m, alignItems: 'center' }}>
      {aktiv && <View style={{ position: 'absolute', top: 4 * m, width: 10, height: 10, borderRadius: 5, backgroundColor: F.tinte, borderWidth: 2, borderColor: F.weiss }} />}
    </Pressable>
  );
}

/** Bauanimation: Das Gebäude wächst aus dem Boden, ein Ring läuft nach außen. */
function Neubau({ id, alt, stufe, m, flaechen, onGebaut }: { id: string; alt: number; stufe: number; m: number; flaechen: Flaeche[]; onGebaut: () => void }) {
  const ruhig = useRuhig();
  const k = VIERTEL.findIndex((v) => v.gebaeude.some((g) => g.id === id));
  const o = ortVon(k, VIERTEL[k].gebaeude.find((g) => g.id === id)!, stufe);
  const w = useSharedValue(ruhig ? 1 : alt === 0 ? 0 : 0.55), ring = useSharedValue(0), sicht = useSharedValue(ruhig || alt === 0 ? 1 : 0);
  useEffect(() => {
    if (ruhig) { const t = setTimeout(onGebaut, 250); return () => clearTimeout(t); }
    sicht.value = withDelay(450, withTiming(1, { duration: 120 }));
    w.value = withDelay(450, withSpring(1, { damping: 9, stiffness: 95, mass: 0.9 }));
    ring.value = withDelay(620, withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) }, (fertig) => { if (fertig) scheduleOnRN(onGebaut); }));
    // Die Animation läuft genau einmal je Gebäude und Stufe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const haus = useAnimatedStyle(() => ({ opacity: sicht.value, transform: [{ scaleY: Math.max(0.001, w.value) }, { scaleX: 0.75 + 0.25 * w.value }] }));
  const kreis = useAnimatedStyle(() => ({ opacity: ring.value === 0 ? 0 : 0.9 * (1 - ring.value), transform: [{ scaleX: 0.3 + ring.value * 1.5 }, { scaleY: (0.3 + ring.value * 1.5) / 2 }] }));
  const r = 46 * m;
  return (
    <>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: o.x * m - r, top: o.y * m - r, width: 2 * r, height: 2 * r, borderRadius: r, borderWidth: 9, borderColor: F.gelb }, kreis]} />
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { transformOrigin: [o.x * m, o.fuss * m, 0] }, haus]}><Bild flaechen={flaechen} /></Animated.View>
    </>
  );
}
