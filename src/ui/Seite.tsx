import { router, useRoute } from 'expo-router';
import { useNavigationState } from 'expo-router/react-navigation';
import type { ReactNode } from 'react';
import { Platform, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Kopf } from './Bausteine';
import { useThema } from '@/ui/Thema';
import { BREITE, F, T } from './theme';

export const zurueck = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Abstand oben. Auf dem iPhone liegt eine Seite als Blatt unter der Uhrzeit und braucht deren Platz nicht, außer sie ist die erste. */
export function useOben() {
  const r = useSafeAreaInsets(), schluessel = useRoute().key;
  // Nicht navigation.getState(): Das kennt beim ersten Zeichnen die neue Seite noch nicht, und oben bliebe eine Lücke.
  const erste = useNavigationState((s) => s.routes[0]?.key === schluessel);
  return Platform.OS === 'ios' && !erste ? 18 : Math.max(r.top, 14);
}
/** Einfache Seite mit Titel und Schließen-Knopf. */
export function Seite({ titel, children, unten, reiter, rechts }: { /** Einer der Bereiche in der Leiste unten: ohne Schließen, dafür mit Platz für etwas rechts neben dem Titel. */ reiter?: boolean; rechts?: ReactNode; titel: string; children: ReactNode; unten?: ReactNode }) {
  useThema();
  const r = useSafeAreaInsets(), oben = useOben();
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingTop: reiter ? r.top + 14 : oben, paddingHorizontal: 22, paddingBottom: unten ? 20 : reiter ? 28 : r.bottom + 32 }}>
        {reiter ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}><Text accessibilityRole="header" style={[T.gross, { flex: 1 }]}>{titel}</Text>{rechts}</View> : <Kopf titel={titel} onZurueck={zurueck} />}
        {children}
      </ScrollView>
      {unten && <View style={{ width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingTop: 10, paddingBottom: Math.max(r.bottom, 18), gap: 10 }}>{unten}</View>}
    </View>
  );
}
