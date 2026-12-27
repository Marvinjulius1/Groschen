import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Kopf } from './Bausteine';
import { useThema } from '@/ui/Thema';
import { BREITE, F } from './theme';

export const zurueck = () => (router.canGoBack() ? router.back() : router.replace('/'));
/** Einfache Seite mit Titel und Schließen-Knopf. */
export function Seite({ titel, children, unten }: { titel: string; children: ReactNode; unten?: ReactNode }) {
  useThema();
  const r = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingTop: Math.max(r.top, 14), paddingHorizontal: 22, paddingBottom: (unten ? 20 : r.bottom + 32) }}>
        <Kopf titel={titel} onZurueck={zurueck} />
        {children}
      </ScrollView>
      {unten && <View style={{ width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingTop: 10, paddingBottom: Math.max(r.bottom, 18), gap: 10 }}>{unten}</View>}
    </View>
  );
}
