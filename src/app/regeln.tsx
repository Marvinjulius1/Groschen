import { Text, View } from 'react-native';
import { REGELN_STAND } from '@/config/konto';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const TEILE: [string, string[]][] = [
  ['So gehen wir miteinander um', ['Konten gibt es ab 16.', 'Namen beleidigen niemanden und täuschen niemanden.', 'Du gibst dich nicht als andere Person, Bank oder als Groschen-Team aus.', 'Wer stört, wird gemeldet. Wir schauen es an und können Namen zurücksetzen oder Konten für andere ausblenden.']],
  ['Das speichern wir', ['Deine E-Mail-Adresse, damit du dich anmelden kannst.', 'Dein Passwort nur unkenntlich gemacht. Lesen kann es niemand, auch wir nicht.', 'Nutzername und Avatar.', 'Was du gelernt und gebaut hast, deine Groschen und Abzeichen.', 'Wie lang deine Flamme ist und an welchen Tagen du gelernt hast. Das siehst nur du.', 'Welche Geschenke du Nachbarn dagelassen hast. Deinen Namen sieht dabei nur, wer beschenkt wurde.', 'Deine Antworten in einem Quiz zu zweit, höchstens 14 Tage lang. Sehen kann sie nur die Person, mit der du spielst, und erst wenn ihr beide fertig seid.', 'Wem du folgst, wer dir folgt, wen du blockierst und was du meldest.', 'Dass du bestätigt hast, mindestens 16 zu sein. Dein Geburtsdatum fragen wir nicht.']],
  ['Das speichern wir nicht', ['Echte Finanzdaten, Standort, Fotos oder dein Adressbuch.', 'Welche Fragen du beim Lernen falsch hattest und was du Groschen fragst. Das bleibt auf deinem Gerät.', 'Was gerade bei dir ansteht und wann du etwas wiederholst.', 'Ob und wann du erinnert werden willst. Das macht dein Handy allein.', 'Es gibt keine Werbung und kein Tracking durch Dritte.']],
  ['Das kannst du jederzeit', ['Alle Daten exportieren.', 'Dein Konto in der App vollständig löschen.', 'Einstellen, wer was sieht.']],
];
export default function Regeln() {
  useThema();
  return (
    <Seite titel="Regeln und Datenschutz">
      <View style={{ backgroundColor: F.feld, borderRadius: 16, padding: 18, marginBottom: 24 }}><Text style={T.fett}>Entwurf für den Prototyp</Text><Text style={T.neben}>Stand {REGELN_STAND.split('-').reverse().join('.')}. Vor dem Start kommt hier der geprüfte rechtliche Text mit Anbieter und Kontakt hin.</Text></View>
      {TEILE.map(([t, l]) => <View key={t} style={{ gap: 10, marginBottom: 26 }}><Text accessibilityRole="header" style={T.titel}>{t}</Text>{l.map((x) => <Text key={x} style={T.text}>{x}</Text>)}</View>)}
    </Seite>
  );
}
