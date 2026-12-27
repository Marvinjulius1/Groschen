import { router } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { gebaeudeZuLektion, LEXIKON } from '@/content';
import { Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, schrift, T } from '@/ui/theme';

export default function Lexikon() {
  useThema();
  const [suche, setSuche] = useState('');
  const w = suche.trim().toLowerCase();
  const treffer = LEXIKON.filter((b) => !w || b.name.toLowerCase().includes(w) || b.text.toLowerCase().includes(w)).sort((a, b) => Number(b.name.toLowerCase().includes(w)) - Number(a.name.toLowerCase().includes(w)));
  return (
    <Seite titel="Lexikon">
      <TextInput value={suche} onChangeText={setSuche} placeholder="Wort suchen" placeholderTextColor={F.grau} accessibilityLabel="Wort suchen" autoCorrect={false} style={{ height: 54, borderRadius: 27, backgroundColor: F.feld, paddingHorizontal: 20, fontSize: 18, color: F.tinte, marginBottom: 10, ...schrift(500) }} />
      {treffer.map((b) => {
        const g = gebaeudeZuLektion(b.lektion);
        return (
          <View key={b.name} style={{ paddingVertical: 14, borderBottomWidth: 1, borderColor: F.linie, gap: 3 }}>
            <Text style={[T.fett, { fontSize: 20, lineHeight: 26 }]}>{b.name}</Text>
            <Text style={[T.text, { fontSize: 18, lineHeight: 26 }]}>{b.text}</Text>
            {g && <Tipp role="link" onPress={() => router.dismissTo({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } })} style={{ minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' }}><Text style={[T.fett, { fontSize: 16, color: F.blauText }]}>{g.name} ansehen</Text></Tipp>}
          </View>
        );
      })}
      {!treffer.length && <Text style={T.neben}>Dazu habe ich noch nichts. Versuch ein kürzeres Wort.</Text>}
    </Seite>
  );
}
