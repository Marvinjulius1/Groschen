import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View, type AccessibilityState, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import Svg, { Path, Rect } from 'react-native-svg';
import { useGefuehl, useRuhig } from '@/lib/gefuehl';
import { F, T } from './theme';

/** Grundknopf: gibt beim Drücken nach und federt zurück. */
export function Tipp({ onPress, children, style, label, role = 'button', state, disabled, hitSlop }: {
  onPress?: () => void; children: ReactNode; style?: StyleProp<ViewStyle>; label?: string; role?: 'button' | 'link' | 'switch' | 'radio' | 'checkbox'; state?: AccessibilityState; disabled?: boolean; hitSlop?: number;
}) {
  const g = useGefuehl(), ruhig = useRuhig();
  const s = useSharedValue(1);
  const stil = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <Pressable accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ disabled, ...state }} aria-checked={state?.checked} disabled={disabled} hitSlop={hitSlop}
      onPressIn={() => { g.tipp(); if (!ruhig) s.set(withTiming(0.955, { duration: 80 })); }}
      onPressOut={() => { s.set(withSpring(1, { damping: 11, stiffness: 320 })); }}
      onPress={onPress} style={StyleSheet.flatten(style)?.flex ? { flex: 1 } : undefined}>
      <Animated.View style={[style, stil]}>{children}</Animated.View>
    </Pressable>
  );
}
export function Knopf({ text, onPress, art = 'voll', disabled }: { text: string; onPress: () => void; art?: 'voll' | 'leise'; disabled?: boolean }) {
  return (
    <Tipp onPress={onPress} disabled={disabled} style={[st.knopf, art === 'leise' && st.leise, disabled && st.aus]}>
      <Text style={[T.fett, { textAlign: 'center', color: disabled ? F.grau : art === 'voll' ? F.weiss : F.tinte }]}>{text}</Text>
    </Tipp>
  );
}
const PFADE = {
  zu: 'M5 5 L19 19 M19 5 L5 19', haken: 'M5 13 L10 18 L19 7', zurueck: 'M15 5 L8 12 L15 19', senden: 'M12 19 V5 M6 11 L12 5 L18 11',
  regler: 'M4 8 H11 M17 8 H20 M4 16 H7 M13 16 H20 M14 5.5 V10.5 M10 13.5 V18.5', loeschen: 'M9 6 H20 V18 H9 L3 12 Z M12 10 L16 14 M16 10 L12 14', weiter: 'M9 5 L16 12 L9 19', suche: 'M10.5 4 a6.5 6.5 0 1 0 0.01 0 M15.5 15.5 L20 20', raster: 'M5 5 H10 V10 H5 Z M14 5 H19 V10 H14 Z M5 14 H10 V19 H5 Z M14 14 H19 V19 H14 Z',
  schloss: 'M6 11 H18 V19 H6 Z M9 11 V8 A3 3 0 0 1 15 8 V11',
} as const;
export function Zeichen({ name, groesse = 24, farbe = F.tinte }: { name: keyof typeof PFADE; groesse?: number; farbe?: string }) {
  return <Svg width={groesse} height={groesse} viewBox="0 0 24 24" aria-hidden><Path d={PFADE[name]} stroke={farbe} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" /></Svg>;
}
export function RundKnopf({ name, label, onPress, leer }: { name: keyof typeof PFADE; label: string; onPress: () => void; leer?: boolean }) {
  return <Tipp onPress={onPress} label={label} style={[st.rund, leer && { backgroundColor: 'transparent' }]}><Zeichen name={name} groesse={22} /></Tipp>;
}
export function MiniMuenze({ groesse = 20 }: { groesse?: number }) {
  return <Svg width={groesse} height={groesse} viewBox="0 0 20 20" aria-hidden><Rect x={3} y={1} width={17} height={18} rx={9} fill="#E88700" /><Rect x={0} y={1} width={17.5} height={18} rx={9} fill={F.gelb} /></Svg>;
}
export function Kopf({ titel, onZurueck }: { titel: string; onZurueck: () => void }) {
  return (
    <View style={{ gap: 14, marginBottom: 18 }}>
      <View style={{ marginLeft: -10, alignSelf: 'flex-start' }}><RundKnopf name="zu" label="Schließen" onPress={onZurueck} leer /></View>
      <Text accessibilityRole="header" style={T.gross}>{titel}</Text>
    </View>
  );
}
const st = StyleSheet.create({
  knopf: { minHeight: 56, borderRadius: 28, backgroundColor: F.tinte, justifyContent: 'center', paddingHorizontal: 22, paddingVertical: 12 },
  leise: { backgroundColor: F.feld },
  aus: { backgroundColor: F.feld },
  rund: { width: 44, height: 44, borderRadius: 22, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
});
