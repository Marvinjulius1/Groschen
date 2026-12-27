import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { useStand, type Stand } from '@/state/stand';
import { Knopf, Schalter } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { F, T } from '@/ui/theme';

const SCHALTER: { name: keyof Stand['einstellungen']; titel: string; text: string }[] = [
  { name: 'ton', titel: 'Ton', text: 'Der Klang, wenn der Groschen fällt' },
  { name: 'haptik', titel: 'Vibration', text: 'Kurzes Feedback beim Tippen' },
  { name: 'ruhig', titel: 'Bewegung reduzieren', text: 'Gilt auch, wenn dein Gerät es so eingestellt hat' },
];
export default function Einstellungen() {
  const { stand, tu } = useStand();
  const [sicher, setSicher] = useState(false);
  return (
    <Seite titel="Einstellungen">
      {SCHALTER.map((s) => <Schalter key={s.name} titel={s.titel} text={s.text} an={stand.einstellungen[s.name]} onPress={() => tu({ t: 'einstellung', name: s.name })} />)}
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
