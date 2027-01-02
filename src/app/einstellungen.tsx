import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { ERINNERN_GEHT } from '@/lib/erinnern';
import { useKonto } from '@/konto/Konto';
import { useStand, type Aussehen } from '@/state/stand';
import { startViertel, ZIELE } from '@/state/ziel';
import { Knopf, Schalter, Tipp, Zeile, type Zeichenname } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const SCHALTER: { name: 'ton' | 'haptik' | 'ruhig'; titel: string; text: string; zeichen: Zeichenname }[] = [
  { name: 'ton', zeichen: 'ton', titel: 'Ton', text: 'Der Klang, wenn der Groschen fällt' },
  { name: 'haptik', zeichen: 'handy', titel: 'Vibration', text: 'Kurzes Feedback beim Tippen' },
  { name: 'ruhig', zeichen: 'welle', titel: 'Bewegung reduzieren', text: 'Gilt auch, wenn dein Gerät es so eingestellt hat' },
];
const AUSSEHEN: [Aussehen, string][] = [['auto', 'Wie das Handy'], ['hell', 'Hell'], ['dunkel', 'Dunkel']];
export default function Einstellungen() {
  useThema();
  const { stand, tu } = useStand(), { ich } = useKonto();
  const [sicher, setSicher] = useState(false);
  return (
    <Seite titel="Einstellungen">
      {SCHALTER.map((s) => <Schalter key={s.name} zeichen={s.zeichen} titel={s.titel} text={s.text} an={stand.einstellungen[s.name]} onPress={() => tu({ t: 'einstellung', name: s.name })} />)}
      {ERINNERN_GEHT && <Zeile zeichen="glocke" titel="Erinnerung" text={stand.einstellungen.erinnerung ? `Um ${stand.einstellungen.erinnerung} Uhr, wenn du noch nicht gelernt hast` : 'Aus'} onPress={() => router.push('/erinnerung')} />}
      <Zeile zeichen="haus" titel="Was steht bei dir an?" text={`${ZIELE.find((z) => z.id === (stand.einstellungen.ziel ?? 'alles'))!.name}, los geht es mit ${startViertel(stand.einstellungen.ziel).name}`} onPress={() => router.push('/ziel')} />
      <View style={{ gap: 12, marginTop: 22 }}>
        <Text accessibilityRole="header" style={T.titel}>Aussehen der App</Text>
        <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', gap: 10 }}>
          {AUSSEHEN.map(([wert, text]) => { const an = stand.einstellungen.aussehen === wert; return (
            <View key={wert} style={{ flex: 1 }}><Tipp role="radio" state={{ checked: an, selected: an }} label={text} onPress={() => tu({ t: 'aussehen', wert })} style={{ gap: 8, alignItems: 'center' }}>
              <View style={{ width: '100%', padding: 4, borderRadius: 16, borderWidth: 3, borderColor: an ? F.blauText : 'transparent' }}><Vorschau wert={wert} /></View>
              <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={[T.fett, { fontSize: 15, lineHeight: 20, color: an ? F.tinte : F.grau }]}>{text}</Text>
            </Tipp></View>); })}
        </View>
        <Text style={T.klein}>Deine Stadt hat ihre eigene Uhr: Ab 8 Uhr ist es dort hell, ab 18 Uhr gehen die Laternen an.</Text>
      </View>
      {stand.konto && <View style={{ marginTop: 26 }}>
        <Text accessibilityRole="header" style={[T.titel, { marginBottom: 6 }]}>Dein Konto</Text>
        {ich && <Zeile zeichen="person" titel="Avatar, Name und Lieblinge" text="Bis zu 3 Abzeichen kannst du oben anheften" onPress={() => router.push('/profil-bauen')} />}
        {ich && <Zeile zeichen="schloss" titel="Wer sieht was?" text={ich.oeffentlich ? 'Dein Profil ist öffentlich' : 'Dein Profil ist privat'} onPress={() => router.push('/sichtbarkeit')} />}
        <Zeile zeichen="regler" titel="Konto verwalten" text="Daten, Blockierte, Abmelden, Löschen" onPress={() => router.push('/konto-verwalten')} />
        {ich?.admin && <Zeile zeichen="blatt" titel="Meldungen bearbeiten" text="Nur für das Team" onPress={() => router.push('/meldungen')} />}
      </View>}
      <View style={{ marginTop: 20 }}>
        <Zeile zeichen="frage" titel="Anleitung noch mal zeigen" onPress={() => { tu({ t: 'anleitung', schritt: 0 }); router.dismissTo('/stadt'); }} />
        <Zeile zeichen="blatt" titel="Quellen" text="Woher die Zahlen kommen und von wann" onPress={() => router.push('/quellen')} />
        <Zeile zeichen="stern" titel={MARKE.pro} text="Was später dazukommt" onPress={() => router.push('/pro')} />
        <Zeile zeichen="schloss" titel="Regeln und Datenschutz" onPress={() => router.push('/regeln')} />
        {stand.konto ? null : sicher ? <View style={{ gap: 12, backgroundColor: F.koralleHell, borderRadius: 16, padding: 18 }}>
          <Text style={T.text}>Das löscht deine Stadt und deine {MARKE.waehrung} auf diesem Gerät.</Text>
          <Knopf text="Ja, neu anfangen" onPress={() => { tu({ t: 'neustart' }); router.dismissTo('/'); router.replace('/willkommen'); }} />
          <Knopf art="leise" text="Lieber behalten" onPress={() => setSicher(false)} />
        </View> : <Zeile zeichen="neu" titel="Neu anfangen" onPress={() => setSicher(true)} />}
        <Text style={[T.klein, { marginTop: 8 }]}>{MARKE.name}. {MARKE.slogan} Prototyp. {stand.konto ? 'Dein Fortschritt ist in deinem Konto gesichert.' : 'Dein Fortschritt bleibt auf diesem Gerät.'} {MARKE.name} erklärt Wissen und ersetzt keine Anlage-, Steuer- oder Rechtsberatung.</Text>
      </View>
    </Seite>
  );
}
/** Kleines Bild der App, hell, dunkel oder halb und halb. */
function Vorschau({ wert }: { wert: Aussehen }) {
  const halb = (d: boolean) => (
    <View key={String(d)} style={{ flex: 1, backgroundColor: d ? '#15181D' : '#FFFFFF', justifyContent: 'flex-end', gap: 6, padding: 11 }}>
      <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: F.gelb, marginBottom: 6 }} />
      <View style={{ height: 7, borderRadius: 4, backgroundColor: d ? '#F4F5F7' : '#111318' }} />
      <View style={{ height: 7, width: '65%', borderRadius: 4, backgroundColor: d ? '#4D5560' : '#C9CED4' }} />
    </View>
  );
  return <View aria-hidden style={{ height: 96, borderRadius: 19, borderWidth: 1, borderColor: F.linie, overflow: 'hidden', flexDirection: 'row' }}>{wert === 'auto' ? [halb(false), halb(true)] : halb(wert === 'dunkel')}</View>;
}
