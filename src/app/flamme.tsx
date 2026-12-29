import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { AUS, flammeAm, woche } from '@/state/flamme';
import { heute } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Knopf, Zeichen } from '@/ui/Bausteine';
import { Flamme, WACHSTUM } from '@/ui/Flamme';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, stil, T } from '@/ui/theme';

const tage = (n: number) => (n === 1 ? '1 Tag' : `${n} Tage`);
export default function FlammenSeite() {
  useThema();
  const { stand } = useStand(), f = stand.flamme ?? AUS, jetzt = flammeAm(f, heute()), naechste = WACHSTUM.find((n) => n > jetzt.reihe);
  return (
    <Seite titel="Deine Flamme">
      <View style={{ alignItems: 'center', gap: 4 }}>
        <Flamme reihe={jetzt.reihe} groesse={104} gesicht={false} />
        <Text style={[T.gross, { fontSize: 36, lineHeight: 44 }]}>{jetzt.reihe ? tage(jetzt.reihe) : 'Bereit'}</Text>
        <Text style={[T.neben, { textAlign: 'center', maxWidth: 330 }]}>
          {jetzt.heute ? 'Heute hast du schon gelernt. Schön.' : jetzt.reihe ? 'Eine Lektion heute, und sie wächst weiter.' : f.tage ? 'Mit der nächsten Lektion brennt sie wieder.' : 'Mit deiner ersten Lektion geht sie an.'}
        </Text>
      </View>
      <View style={st.woche}>
        {woche(f, heute()).map((t) => (
          <View key={t.name} accessible accessibilityLabel={`${t.name}: ${t.an ? 'gelernt' : t.spaeter ? 'kommt noch' : t.heute ? 'heute' : 'Pause'}`} style={{ flex: 1, alignItems: 'center', gap: 7 }}>
            <View style={[st.tag, t.an && { backgroundColor: F.tinte }, t.heute && !t.an && { borderWidth: 2, borderColor: F.tinte }]}>{t.an && <Zeichen name="haken" groesse={20} farbe={F.weiss} />}</View>
            <Text maxFontSizeMultiplier={1.2} style={[T.klein, t.heute && { color: F.tinte }]}>{t.name}</Text>
          </View>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 24 }}>
        {[['Längste Flamme', f.rekord], ['Lerntage insgesamt', f.tage]].map(([n, z]) => <View key={n} style={{ flex: 1, gap: 2 }}><Text style={T.gross}>{z}</Text><Text style={T.klein}>{n}</Text></View>)}
      </View>
      <View style={st.regel}>
        <Text style={T.fett}>So brennt sie</Text>
        <Text style={T.neben}>Eine geschaffte Lektion am Tag zählt. Wiederholen und Üben zählen auch.</Text>
        <Text style={T.neben}>Ein Tag Pause ist immer drin. Nach einer längeren Pause startet eine neue Flamme. Rekord, Lerntage und deine Stadt bleiben dir.</Text>
        {naechste && jetzt.reihe > 0 && <Text style={T.neben}>Bei {naechste} Tagen wird sie größer.</Text>}
      </View>
      <Text style={[T.klein, { marginTop: 14 }]}>Deine Flamme siehst nur du.</Text>
      {!jetzt.heute && <Knopf text="Zur Stadt" onPress={() => router.dismissTo('/stadt')} style={{ marginTop: 18 }} />}
    </Seite>
  );
}
const st = stil((F) => ({
  woche: { flexDirection: 'row', marginTop: 26 },
  tag: { width: 36, height: 36, borderRadius: 18, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
  regel: { marginTop: 24, gap: 8, backgroundColor: F.feld, borderRadius: 16, padding: 20 },
}));
