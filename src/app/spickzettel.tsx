import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { GEBAEUDE, lektion, spickzettel, VIERTEL } from '@/content';
import { useStand } from '@/state/stand';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, schrift, T } from '@/ui/theme';

/** Kurze Karten zum Nachschlagen, sortiert nach der Situation, in der man sie braucht. Jede geschaffte Lektion bringt ihre mit. */
export default function Spickzettel() {
  useThema();
  const { stand } = useStand(), p = useLocalSearchParams<{ haus?: string }>();
  const [suche, setSuche] = useState(''), [auf, setAuf] = useState<string | undefined>(p.haus);
  const w = suche.trim().toLowerCase(), da = GEBAEUDE.filter((g) => stand.stufen[g.id] > 0).map((g) => ({ g, l: lektion(g.lektion)!, z: spickzettel(g.lektion)! })).filter((x) => x.z);
  // Aus der Stadt oder nach einer Lektion geöffnet: Der passende Zettel steht ganz oben.
  const passt = da.filter(({ g, l, z }) => !w || [z.wann, ...z.punkte, l.titel, g.thema].some((t) => t.toLowerCase().includes(w)));
  const oben = w ? undefined : passt.find((x) => x.g.id === p.haus), rest = passt.filter((x) => x !== oben);
  const karte = ({ g, l, z }: (typeof da)[number]) => {
    const offen = auf === g.id;
    return (
      <View key={g.id} style={{ backgroundColor: F.feld, borderRadius: 16, marginBottom: 10 }}>
        <Tipp onPress={() => setAuf(offen ? undefined : g.id)} label={z.wann} state={{ expanded: offen }} style={{ minHeight: 60, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 18, paddingVertical: 14 }}>
          <Text style={[T.fett, { flex: 1 }]}>{z.wann}</Text><View style={{ transform: [{ rotate: offen ? '90deg' : '0deg' }] }}><Zeichen name="weiter" groesse={18} farbe={F.grau} /></View>
        </Tipp>
        {offen && <View style={{ paddingHorizontal: 18, paddingBottom: 16, gap: 12 }}>
          {z.punkte.map((t) => <View key={t} style={{ flexDirection: 'row', gap: 11 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: F.gruen, marginTop: 9 }} /><Text style={[T.text, { flex: 1, fontSize: 18, lineHeight: 26 }]}>{t}</Text></View>)}
          <Text style={T.klein}>Aus „{l.titel}“, Stand {l.stand.split('-').reverse().join('.')}. Ersetzt keine Beratung.</Text>
          <Tipp role="link" onPress={() => router.dismissTo({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } })} style={{ minHeight: 44, justifyContent: 'center', alignSelf: 'flex-start' }}><Text style={[T.fett, { fontSize: 16, color: F.blauText }]}>{g.name} ansehen</Text></Tipp>
        </View>}
      </View>
    );
  };
  return (
    <Seite titel="Spickzettel">
      <Text style={[T.neben, { marginBottom: 16 }]}>{!da.length ? 'Nach deiner ersten Lektion liegt hier der erste Zettel.' : da.length < GEBAEUDE.length ? 'Zum Nachschlagen, wenn es drauf ankommt. Jede neue Lektion bringt einen dazu.' : 'Zum Nachschlagen, wenn es drauf ankommt.'}</Text>
      {da.length > 5 && <TextInput value={suche} onChangeText={setSuche} placeholder="Zum Beispiel Kaution" placeholderTextColor={F.grau} accessibilityLabel="Spickzettel suchen" autoCorrect={false} style={{ height: 54, borderRadius: 27, backgroundColor: F.feld, paddingHorizontal: 20, fontSize: 18, color: F.tinte, marginBottom: 16, ...schrift(500) }} />}
      {oben && karte(oben)}
      {VIERTEL.map((v) => { const l = rest.filter((x) => x.g.viertel.id === v.id); return l.length > 0 && <View key={v.id} style={{ marginTop: 12 }}><Text accessibilityRole="header" style={[T.neben, { marginBottom: 8 }]}>{v.name}</Text>{l.map(karte)}</View>; })}
      {da.length > 0 && !passt.length && <Text style={T.neben}>Dazu habe ich noch keinen. Versuch ein kürzeres Wort.</Text>}
    </Seite>
  );
}
