import { Text, View } from 'react-native';
import { Wahl } from '@/konto/Teile';
import { useGefuehl } from '@/lib/gefuehl';
import { useStand } from '@/state/stand';
import { startViertel, ZIELE } from '@/state/ziel';
import { Knopf } from '@/ui/Bausteine';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

/** Das eigene Ziel später ändern. Gebautes und Angefangenes bleibt. */
export default function ZielSeite() {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), ziel = stand.einstellungen.ziel ?? 'alles';
  return (
    <Seite titel="Was steht bei dir an?" unten={<Knopf text="Fertig" onPress={zurueck} />}>
      <Text style={[T.neben, { marginBottom: 18 }]}>Danach richtet sich, welches Viertel zuerst drankommt. Antippen und lernen kannst du immer überall.</Text>
      <View accessibilityRole="radiogroup" style={{ gap: 10 }}>{ZIELE.map((z) => <Wahl key={z.id} titel={z.name} text={z.text} an={ziel === z.id} onPress={() => { g.tipp(); tu({ t: 'ziel', ziel: z.id }); }} />)}</View>
      <Text style={[T.klein, { marginTop: 18 }]}>Es geht los mit: {startViertel(ziel).name}. Deine Antwort bleibt auf diesem Gerät.</Text>
    </Seite>
  );
}
