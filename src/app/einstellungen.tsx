import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { useStand, type Aussehen } from '@/state/stand';
import { Knopf, Schalter, Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const SCHALTER: { name: 'ton' | 'haptik' | 'ruhig'; titel: string; text: string }[] = [
  { name: 'ton', titel: 'Ton', text: 'Der Klang, wenn der Groschen fällt' },
  { name: 'haptik', titel: 'Vibration', text: 'Kurzes Feedback beim Tippen' },
  { name: 'ruhig', titel: 'Bewegung reduzieren', text: 'Gilt auch, wenn dein Gerät es so eingestellt hat' },
];
const AUSSEHEN: [Aussehen, string][] = [['auto', 'Wie das Handy'], ['hell', 'Hell'], ['dunkel', 'Dunkel']];
export default function Einstellungen() {
  useThema();
  const { stand, tu } = useStand();
  const [sicher, setSicher] = useState(false);
  return (
    <Seite titel="Einstellungen">
      {SCHALTER.map((s) => <Schalter key={s.name} titel={s.titel} text={s.text} an={stand.einstellungen[s.name]} onPress={() => tu({ t: 'einstellung', name: s.name })} />)}
      <View style={{ gap: 10, marginTop: 22 }}>
        <Text style={T.fett}>Aussehen der App</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 5, padding: 5, borderRadius: 27, backgroundColor: F.feld }}>
          {AUSSEHEN.map(([wert, text]) => { const an = stand.einstellungen.aussehen === wert; return (
            <View key={wert} style={{ flexGrow: wert === 'auto' ? 1.7 : 1, flexBasis: 0 }}><Tipp role="radio" state={{ checked: an, selected: an }} label={text} onPress={() => tu({ t: 'aussehen', wert })} style={{ minHeight: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: an ? F.tinte : 'transparent' }}><Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[T.fett, { fontSize: 16, color: an ? F.weiss : F.tinte }]}>{text}</Text></Tipp></View>); })}
        </View>
        <Text style={T.klein}>Deine Stadt hat ihre eigene Uhr: Ab 8 Uhr ist es dort hell, ab 18 Uhr gehen die Laternen an.</Text>
      </View>
      <View style={{ gap: 12, marginTop: 26 }}>
        <Knopf art="leise" text="Quellen und Stand der Werte" onPress={() => router.push('/quellen')} />
        <Knopf art="leise" text={`${MARKE.pro} ansehen`} onPress={() => router.push('/pro')} />
        <Knopf art="leise" text="Regeln und Datenschutz" onPress={() => router.push('/regeln')} />
        {stand.konto ? <Knopf art="leise" text="Konto verwalten" onPress={() => router.push('/konto-verwalten')} /> : sicher ? <View style={{ gap: 12, backgroundColor: F.koralleHell, borderRadius: 28, padding: 18 }}>
          <Text style={T.text}>Das löscht deine Stadt und deine {MARKE.waehrung} auf diesem Gerät.</Text>
          <Knopf text="Ja, neu anfangen" onPress={() => { tu({ t: 'neustart' }); router.dismissTo('/'); router.replace('/willkommen'); }} />
          <Knopf art="leise" text="Lieber behalten" onPress={() => setSicher(false)} />
        </View> : <Knopf art="leise" text="Neu anfangen" onPress={() => setSicher(true)} />}
        <Text style={[T.klein, { marginTop: 8 }]}>{MARKE.name}. {MARKE.slogan} Prototyp. {stand.konto ? 'Dein Fortschritt ist in deinem Konto gesichert.' : 'Dein Fortschritt bleibt auf diesem Gerät.'} {MARKE.name} erklärt Wissen und ersetzt keine Anlage-, Steuer- oder Rechtsberatung.</Text>
      </View>
    </Seite>
  );
}
