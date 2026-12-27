import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { VIERTEL } from '@/content';
import { KI_FRAGEN_FREI } from '@/state/stand';
import { Knopf, Zeichen } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const PRO = VIERTEL.filter((v) => v.pro).map((v) => v.name).join(' und ');
const FREI = VIERTEL.filter((v) => !v.pro).map((v) => v.name).join(', ');
/** Reine Ansicht. Hier ist keine Zahlung angebunden. */
export default function Pro() {
  useThema();
  return (
    <Seite titel={MARKE.pro} unten={<>
      <Knopf text="Kaufen ist im Prototyp aus" disabled onPress={() => {}} />
      <Knopf text="Kostenlos weiterlernen" onPress={zurueck} />
    </>}>
      <View style={{ gap: 26 }}>
        <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
          <Text style={[T.text, { flex: 1 }]}>Für alle, die tiefer rein wollen. Die Grundlagen bleiben kostenlos.</Text><BewegteFigur auftritt="da" groesse={84} mimik="frech" />
        </View>
        <Liste titel="Das ist in Pro dabei" grund={F.gelbHell} punkte={[`Die schweren Viertel: ${PRO}`, `Mehr Fragen an ${MARKE.figur}`, 'Extra-Übungen zu jedem Gebäude', 'Besondere Deko, zum Beispiel ein Heißluftballon']} />
        <Liste titel="Das hast du ohne Pro" grund={F.feld} punkte={[`Die Viertel ${FREI}`, `${KI_FRAGEN_FREI} Fragen an ${MARKE.figur} pro Tag`, 'Wiederholungen und Profi-Aufgaben', 'Deine Stadt. Sie bleibt immer stehen.']} />
        <View style={{ gap: 4 }}>
          <Text style={T.titel}>X,XX € im Monat</Text>
          <Text style={T.neben}>Der Preis ist ein Platzhalter. Er steht noch nicht fest. {MARKE.waehrung} kannst du auch mit Pro nicht für Geld kaufen.</Text>
        </View>
      </View>
    </Seite>
  );
}
function Liste({ titel, punkte, grund }: { titel: string; punkte: string[]; grund: string }) {
  useThema();
  return (
    <View style={{ backgroundColor: grund, borderRadius: 30, padding: 20, gap: 12 }}>
      <Text accessibilityRole="header" style={[T.titel, { fontSize: 22 }]}>{titel}</Text>
      {punkte.map((p) => <View key={p} style={{ flexDirection: 'row', gap: 10 }}><Zeichen name="haken" /><Text style={[T.neben, { flex: 1, color: F.tinte }]}>{p}</Text></View>)}
    </View>
  );
}
