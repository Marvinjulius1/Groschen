import { useLocalSearchParams } from 'expo-router';
import { Linking, Text, View } from 'react-native';
import { lektion, WERTE, WERTE_ABGERUFEN } from '@/content';
import { Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const de = (n: number) => n.toLocaleString('de-DE');
export default function Quellen() {
  useThema();
  const l = lektion(useLocalSearchParams<{ lektion?: string }>().lektion);
  const liste = l ? WERTE.filter((w) => l.werte.includes(w.id)) : WERTE;
  return (
    <Seite titel="Quellen und Stand">
      {l && liste.length === 0 && <Text style={[T.neben, { marginBottom: 12 }]}>Diese Lektion erklärt nur Prinzipien. Sie nutzt keine Werte, die sich ändern.</Text>}
      {l?.beispiel && <Text style={[T.text, { fontSize: 18, lineHeight: 26, marginBottom: 14 }]}>{l.beispiel}</Text>}
      <Text style={[T.neben, { marginBottom: 12 }]}>Abgerufen am {WERTE_ABGERUFEN.split('-').reverse().join('.')}. Mit PRÜFEN markierte Werte werden vor der Veröffentlichung noch bestätigt.</Text>
      {liste.map((w) => (
        <View key={w.id} style={{ paddingVertical: 14, borderTopWidth: 1, borderColor: F.linie, gap: 3 }}>
          <View style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start' }}>
            <Text style={[T.fett, { flex: 1 }]}>{w.name}</Text>
            {w.status !== 'geprueft' && <View style={{ backgroundColor: F.gelb, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 2 }}><Text style={[T.fett, { fontSize: 14, color: F.schwarz }]}>PRÜFEN</Text></View>}
          </View>
          <Text style={T.neben}>{de(w.gesamt)} {w.einheit}{w.arbeitnehmer !== undefined ? `, dein Anteil ${de(w.arbeitnehmer)} %` : ''}</Text>
          <Text style={T.klein}>{w.gueltig}. {w.notiz}</Text>
          <Tipp role="link" onPress={() => Linking.openURL(w.url).catch(() => {})} style={{ minHeight: 40, justifyContent: 'center' }}><Text style={[T.fett, { fontSize: 16, color: F.blauText }]}>{w.quelle}</Text></Tipp>
        </View>
      ))}
    </Seite>
  );
}
