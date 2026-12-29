import { router, useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { misch } from '@/city/zeichnen';
import { ERFOLGE, istFrei, NICHT_MEHR } from '@/state/erfolge';
import { useStand } from '@/state/stand';
import { DrehAbzeichen } from '@/ui/Abzeichen';
import { Knopf } from '@/ui/Bausteine';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

const datum = (d: string) => { const [j, m, t] = d.split('-').map(Number); return j && m && t ? `${t}.${m}.${j}` : undefined; };
/** Ein Abzeichen ganz groß, mit der Sonderaufgabe dazu. */
export default function AbzeichenSeite() {
  const dunkel = useThema(), { id } = useLocalSearchParams<{ id: string }>(), { stand } = useStand(), e = ERFOLGE.find((x) => x.id === id);
  if (!e) return <Seite titel="Abzeichen"><Text style={T.neben}>Dieses Abzeichen gibt es nicht.</Text></Seite>;
  const am = stand.erfolge[e.id], hat = am !== undefined, frei = istFrei(e, stand), [a, b] = e.stand(stand), seit = hat ? datum(am) : undefined;
  return (
    <Seite titel="Abzeichen" unten={frei ? <Knopf text="Sonderaufgabe starten" onPress={() => router.replace({ pathname: '/lektion/[id]', params: { id: 'sonder', abzeichen: e.id } })} /> : !hat ? <Knopf art="leise" text="Zurück" onPress={zurueck} /> : undefined}>
      <View style={{ alignItems: 'center', gap: 12 }}>
        <View style={{ width: '100%', borderRadius: 24, alignItems: 'center', paddingVertical: 34, marginBottom: 10, backgroundColor: hat || frei ? misch(FARBE[e.farbe], dunkel ? '#0d1117' : '#ffffff', 0.78) : F.feld }}><DrehAbzeichen e={e} groesse={190} offen={!hat} /></View>
        <Text accessibilityRole="header" style={[T.gross, { fontSize: 28, lineHeight: 35, textAlign: 'center' }]}>{e.name}</Text>
        <Text style={[T.neben, { textAlign: 'center' }]}>{hat ? `${e.text}${seit ? ` Geholt am ${seit}.` : ''}` : e.text}</Text>
        {!hat && !NICHT_MEHR.includes(e.id) && <View style={{ width: '100%', backgroundColor: F.feld, borderRadius: 16, padding: 20, gap: 14, marginTop: 10 }}>
          {!!e.vorher && <View style={{ gap: 2 }}><Text style={T.klein}>Zuerst</Text><Text style={T.fett}>{e.vorher}</Text>{!frei && b > 1 && <Text style={T.klein}>{Math.min(a, b)} von {b}</Text>}{frei && <Text style={[T.klein, { color: F.gruenText }]}>Geschafft</Text>}</View>}
          <View style={{ gap: 2 }}><Text style={T.klein}>Sonderaufgabe</Text><Text style={T.fett}>{e.aufgabe}</Text>{!e.pruefung && <Text style={T.klein}>{Math.min(a, b)} von {b}</Text>}</View>
          {e.pruefung && <Text style={T.klein}>Klappt es nicht, versuchst du es einfach noch mal. So oft du willst.</Text>}
        </View>}
      </View>
    </Seite>
  );
}
