import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { useThema } from '@/ui/Thema';
import { F, T, stil } from './theme';

/** Grundknopf: gibt beim Drücken nach und federt zurück. */
export function Tipp({ onPress, children, style, label, role = 'button', state, disabled, hitSlop }: {
  onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; label?: string; role?: 'button' | 'link' | 'switch' | 'radio' | 'checkbox' | 'tab'; state?: AccessibilityState; disabled?: boolean; hitSlop?: number;
}) {
  const g = useGefuehl(), ruhig = useRuhig();
  const s = useSharedValue(1);
  const stil = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled, ...state }} aria-checked={state?.checked} aria-selected={state?.selected} disabled={disabled} hitSlop={hitSlop}
      onPressIn={() => { g.tipp(); if (!ruhig) s.set(withTiming(0.955, { duration: 80 })); }}
      onPressOut={() => { s.set(withSpring(1, { damping: 14, stiffness: 420, mass: 1 })); }}
      onPress={onPress} style={StyleSheet.flatten(style)?.flex ? { flex: 1 } : undefined}>
      <Animated.View style={[style, stil]}>{children}</Animated.View>
    </Pressable>
  );
}
export function Knopf({ text, onPress, art = 'voll', disabled, style }: { text: string; onPress: () => void; art?: 'voll' | 'leise' | 'blau'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  useThema();
  return (
    <Tipp onPress={onPress} disabled={disabled} style={[st.knopf, art === 'leise' && st.leise, art === 'blau' && st.blau, disabled && st.aus, disabled && art === 'blau' && st.blauAus, style]}>
      <Text style={[T.fett, { textAlign: 'center', color: disabled ? (art === 'blau' ? F.blauText : F.grau) : art === 'blau' ? F.rein : art === 'voll' ? F.weiss : F.tinte }]}>{text}</Text>
    </Tipp>
  );
}
const PFADE = {
  geschenk: 'M4 9 H20 V13 H4 Z M5.5 13 V20 H18.5 V13 M12 9 V20 M12 9 Q6 8.5 7.5 5.5 Q9.5 3 12 9 Q14.5 3 16.5 5.5 Q18 8.5 12 9',
  glocke: 'M5 17 H19 L17.2 14.5 V10.5 Q17.2 5.5 12 5.5 Q6.8 5.5 6.8 10.5 V14.5 Z M10 20 H14 M12 5.5 V3.5',
  qr: 'M4 4 H10 V10 H4 Z M14 4 H20 V10 H14 Z M4 14 H10 V20 H4 Z M14 14 H16 M20 14 V16 M14 18 V20 M18 18 H20 V20',
  stift: 'M4 20 L5 15.5 L15.5 5 Q17 3.8 18.6 5.4 Q20.2 7 19 8.5 L8.5 19 Z M13.5 7 L17 10.5',
  zu: 'M5 5 L19 19 M19 5 L5 19', haken: 'M5 13 L10 18 L19 7', zurueck: 'M15 5 L8 12 L15 19', senden: 'M12 19 V5 M6 11 L12 5 L18 11',
  regler: 'M4 8 H11 M17 8 H20 M4 16 H7 M13 16 H20 M14 5.5 V10.5 M10 13.5 V18.5', loeschen: 'M9 6 H20 V18 H9 L3 12 Z M12 10 L16 14 M16 10 L12 14', weiter: 'M9 5 L16 12 L9 19', suche: 'M10.5 4 a6.5 6.5 0 1 0 0.01 0 M15.5 15.5 L20 20', raster: 'M5 5 H10 V10 H5 Z M14 5 H19 V10 H14 Z M5 14 H10 V19 H5 Z M14 14 H19 V19 H14 Z',
  person: 'M12 5 a3.8 3.8 0 1 0 0.01 0 M4.5 20 Q5 14.5 12 14.5 Q19 14.5 19.5 20', punkte: 'M5 12 H5.1 M12 12 H12.1 M19 12 H19.1', plus: 'M12 5 V19 M5 12 H19',
  mischen: 'M4 7 H7 Q10 7 12 12 T17 17 H20 M17 14 L20 17 L17 20 M4 17 H7 Q9 17 10.3 14.8 M13.7 9.2 Q15 7 17 7 H20 M17 4 L20 7 L17 10', frage: 'M8 9 A4 4 0 1 1 13.5 12.7 Q12 13.4 12 15 M12 19 H12.1',
  rechner: 'M6 3.5 H18 V20.5 H6 Z M9.5 7.5 H14.5 M9.5 12 H9.6 M14.4 12 H14.5 M9.5 16 H9.6 M14.4 16 H14.5', baum: 'M12 21 V11 M12 16.5 L15 13.5 M12 14 L9.5 11.5 M9 17 H8 A5 5 0 0 1 6.5 7.5 A5.6 5.6 0 0 1 17.5 7.5 A5 5 0 0 1 16 17 H15',
  stern: 'M12 3.5 L14.6 9 L20.5 9.7 L16.1 13.8 L17.3 19.8 L12 16.8 L6.7 19.8 L7.9 13.8 L3.5 9.7 L9.4 9 Z', liste: 'M4 7 L6 9 L9.5 5 M13 7 H20 M4 16 L6 18 L9.5 14 M13 16 H20', buch: 'M12 6.5 Q8.5 4 4 5 V18 Q8.5 17 12 19.5 Q15.5 17 20 18 V5 Q15.5 4 12 6.5 V19.5',
  zug: 'M7 4 H17 Q19 4 19 6 V14 Q19 17 16 17 H8 Q5 17 5 14 V6 Q5 4 7 4 Z M5 11 H19 M8.5 17 L6.5 20.5 M15.5 17 L17.5 20.5', ton: 'M4 10 V14 H7.5 L12 18 V6 L7.5 10 Z M15.5 9 Q17.5 12 15.5 15 M18.5 6.5 Q22 12 18.5 17.5',
  handy: 'M8 4 H16 V20 H8 Z M4 9 V15 M20 9 V15', welle: 'M3 12 Q6 5 9 12 T15 12 T21 12', blatt: 'M6 3.5 H14 L18 7.5 V20.5 H6 Z M9.5 12 H14.5 M9.5 16 H14.5', neu: 'M19 12 A7 7 0 1 1 16.5 6.6 M17 3 V7 H13',
  teilen: 'M12 15 V4 M7.5 8 L12 3.5 L16.5 8 M5 12.5 V20 H19 V12.5', zeitung: 'M4 5 H16 V19 H6 Q4 19 4 17 Z M16 9 H20 V17 Q20 19 18 19 H16 M7.5 9 H12.5 M7.5 12.5 H12.5 M7.5 16 H10.5', hoch: 'M12 19 V5 M6 11 L12 5 L18 11', runter: 'M12 5 V19 M6 13 L12 19 L18 13',
  flamme: 'M12 21 Q5.5 21 5.5 14.5 Q5.5 11 8.5 8.5 Q9 11 10.5 11.5 Q13 8 11.5 3.5 Q18.5 7.5 18.5 14.5 Q18.5 21 12 21 Z',
  leute: 'M9 5.5 a3.2 3.2 0 1 0 0.01 0 M3 19 Q3.4 14 9 14 Q14.6 14 15 19 M15.5 6 a2.8 2.8 0 0 1 0 5.4 M17.5 14.4 Q20.6 15.2 21 18.6', kleid: 'M4 15 Q4 6 12 6 Q20 6 20 15 M2.5 15.5 H21.5 M12 6 V3.5',
  haus: 'M4 11 L12 4 L20 11 M6 9.5 V20 H18 V9.5 M10 20 V14.5 H14 V20', tasche: 'M5.5 8 H18.5 L19.5 20 H4.5 Z M8.5 10.5 V7.5 A3.5 3.5 0 0 1 15.5 7.5 V10.5',
  mail: 'M3.5 6 H20.5 V18 H3.5 Z M4 7 L12 13 L20 7', auge: 'M2.5 12 Q7 5.5 12 5.5 Q17 5.5 21.5 12 Q17 18.5 12 18.5 Q7 18.5 2.5 12 Z M12 9.3 a2.7 2.7 0 1 0 0.01 0', augezu: 'M3 10 Q7 15 12 15 Q17 15 21 10 M12 15 V18.5 M6 13.5 L4.2 16.5 M18 13.5 L19.8 16.5',
  schloss: 'M6 11 H18 V19 H6 Z M9 11 V8 A3 3 0 0 1 15 8 V11',
} as const;
export type Zeichenname = keyof typeof PFADE;
export function Zeichen({ name, groesse = 24, farbe = F.tinte }: { name: keyof typeof PFADE; groesse?: number; farbe?: string }) {
  return <Svg width={groesse} height={groesse} viewBox="0 0 24 24" aria-hidden><Path d={PFADE[name]} stroke={farbe} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>;
}
export function RundKnopf({ name, label, onPress, leer }: { name: keyof typeof PFADE; label: string; onPress: () => void; leer?: boolean }) {
  useThema();
  return <Tipp onPress={onPress} label={label} style={[st.rund, leer && { backgroundColor: 'transparent' }]}><Zeichen name={name} groesse={22} /></Tipp>;
}
export function MiniMuenze({ groesse = 20 }: { groesse?: number }) {
  useThema();
  return <Svg width={groesse} height={groesse} viewBox="0 0 20 20" aria-hidden><Rect x={3} y={1} width={17} height={18} rx={9} fill="#E88700" /><Rect x={0} y={1} width={17.5} height={18} rx={9} fill={F.gelb} /></Svg>;
}
/** Ein Schein. Den gibt es nur fürs Lernen, damit wächst der Bahnhof. */
export function MiniSchein({ groesse = 20 }: { groesse?: number }) {
  useThema();
  return <Svg width={groesse * 1.4} height={groesse} viewBox="0 0 28 20" aria-hidden><Rect x={1} y={3} width={26} height={15} rx={3.5} fill={F.gruen} /><Rect x={4} y={6} width={20} height={9} rx={2} fill="none" stroke="#ffffff" strokeOpacity={0.55} strokeWidth={1.3} /><Rect x={10.5} y={7} width={7} height={7} rx={3.5} fill="#ffffff" /></Svg>;
}
export function Kopf({ titel, onZurueck }: { titel: string; onZurueck: () => void }) {
  useThema();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 20 }}>
      <Text accessibilityRole="header" style={[T.gross, { flex: 1, paddingTop: 4 }]}>{titel}</Text>
      <RundKnopf name="zu" label="Schließen" onPress={onZurueck} />
    </View>
  );
}
/** Zeichen auf ruhiger Fläche. Farbe bleibt für das, was zählt. */
export function Scheibe({ zeichen, groesse = 40, aus }: { zeichen: Zeichenname; groesse?: number; aus?: boolean }) {
  useThema();
  return <View style={{ width: groesse, height: groesse, borderRadius: groesse * 0.3, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' }}><Zeichen name={zeichen} groesse={groesse * 0.5} farbe={aus ? F.grau : F.tinte} /></View>;
}
/** Zeile mit Schalter. */
export function Schalter({ titel, text, an, onPress, disabled, zeichen }: { zeichen?: Zeichenname; titel: string; text?: string; an: boolean; onPress: () => void; disabled?: boolean }) {
  useThema();
  return (
    <Tipp role="switch" state={{ checked: an }} label={titel} onPress={onPress} disabled={disabled} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 14, borderBottomWidth: zeichen ? 0 : 1, borderColor: F.linie }}>
      {zeichen && <Scheibe zeichen={zeichen} />}
      <View style={{ flex: 1 }}><Text style={T.fett}>{titel}</Text>{text && <Text style={T.klein}>{text}</Text>}</View>
      <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: an ? F.gruen : F.rand, alignItems: an ? 'flex-end' : 'flex-start' }}><View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: F.rein }} /></View>
    </Tipp>
  );
}
/** Zeile, die irgendwohin führt. Mit Zeichen steht sie frei, ohne trennt eine Linie. */
export function Zeile({ titel, text, onPress, aus, marke, zeichen, wert }: { zeichen?: Zeichenname; wert?: string; titel: string; text?: string; onPress: () => void; aus?: boolean; marke?: number }) {
  useThema();
  return (
    <Tipp disabled={aus} onPress={onPress} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: zeichen ? 14 : 12, borderBottomWidth: zeichen ? 0 : 1, borderColor: F.linie, paddingVertical: zeichen ? 9 : 12 }}>
      {zeichen && <Scheibe zeichen={zeichen} aus={aus} />}
      <View style={{ flex: 1 }}><Text style={[T.fett, aus && { color: F.grau }]}>{titel}</Text>{text && <Text style={T.klein}>{text}</Text>}</View>
      {!!marke && <View style={{ minWidth: 30, height: 30, borderRadius: 15, paddingHorizontal: 9, backgroundColor: F.tinte, alignItems: 'center', justifyContent: 'center' }}><Text style={[T.fett, { fontSize: 15, color: F.weiss }]}>{marke}</Text></View>}
      {wert && <Text style={[T.fett, { fontSize: 16 }]}>{wert}</Text>}
      {!aus && !wert && <Zeichen name="weiter" groesse={22} farbe={F.grau} />}
    </Tipp>
  );
}
/** Eine schlichte Zeile: Zeichen, Name, höchstens ein Wert. */
export function Reihe({ zeichen, titel, wert, onPress, aus, label }: { zeichen: Zeichenname; titel: string; wert?: string; onPress: () => void; aus?: boolean; label?: string }) {
  useThema();
  return (
    <Tipp disabled={aus} onPress={onPress} label={label} style={{ minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 14, borderBottomWidth: 1, borderColor: F.linie }}>
      <Zeichen name={zeichen} groesse={22} farbe={aus ? F.grau : F.tinte} /><Text style={[T.text, { flex: 1, fontSize: 17, lineHeight: 23 }, aus && { color: F.grau }]}>{titel}</Text>
      {wert && <Text style={T.neben}>{wert}</Text>}<Zeichen name="weiter" groesse={16} farbe={F.grau} />
    </Tipp>
  );
}
const st = stil((F) => ({
  knopf: { minHeight: 54, borderRadius: 16, backgroundColor: F.tinte, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 12 },
  leise: { backgroundColor: F.feld },
  /** Für den einen wichtigen Schritt auf einer Seite. */
  blau: { backgroundColor: F.blau },
  blauAus: { backgroundColor: F.blauHell },
  aus: { backgroundColor: F.feld },
  rund: { width: 44, height: 44, borderRadius: 22, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
}));
