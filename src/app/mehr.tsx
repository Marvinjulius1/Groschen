import { router, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { LEKTIONEN, LEXIKON, MYTHEN } from '@/content';
import { ERFOLGE } from '@/state/erfolge';
import { einwohner, useStand } from '@/state/stand';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { Figur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { F, T } from '@/ui/theme';

export default function Mehr() {
  const { stand } = useStand();
  const kann = LEKTIONEN.length > 0 && Object.values(stand.stufen).some((s) => s > 0), leute = einwohner(stand);
  const mythen = Object.keys(stand.mythen).length;
  const zeilen: { titel: string; text: string; ziel: Href; aus?: boolean }[] = [
    { titel: 'Bunt gemischt üben', text: !kann ? 'Geht nach deiner ersten Lektion' : stand.wackler.length ? `${stand.wackler.length} ${stand.wackler.length === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : '7 Fragen aus allem, was du kannst', ziel: '/lektion/mix', aus: !kann },
    { titel: 'Stimmt das?', text: `Geldmythen prüfen, ${mythen} von ${MYTHEN.length}`, ziel: '/mythos' },
    { titel: 'Abzeichen', text: `${Object.keys(stand.erfolge).length} von ${ERFOLGE.length}`, ziel: '/erfolge' },
    { titel: 'Im echten Leben', text: 'Kleine Schritte, die wirklich etwas bringen', ziel: '/missionen' },
    { titel: 'Rechner', text: 'Sparziel, Zinseszins, Kredit, Netto', ziel: '/rechner' },
    { titel: 'Lexikon', text: `${LEXIKON.length} Wörter, einfach erklärt`, ziel: '/lexikon' },
    { titel: 'Deko', text: `${stand.groschen} ${MARKE.waehrung} zum Ausgeben`, ziel: '/deko' },
    { titel: 'Einstellungen', text: 'Ton, Vibration, Bewegung, Quellen', ziel: '/einstellungen' },
  ];
  return (
    <Seite titel="Deine Stadt">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: F.gelbHell, borderRadius: 30, padding: 18, marginBottom: 10 }}>
        <Figur groesse={68} mimik={leute ? 'froh' : 'frech'} />
        <View style={{ flex: 1 }}><Text style={T.titel}>{leute ? `${leute} Leute wohnen hier.` : 'Noch wohnt hier niemand.'}</Text><Text style={T.neben}>{leute ? 'Mit jedem Können ziehen mehr ein.' : 'Bau das erste Gebäude, dann zieht jemand ein.'}</Text></View>
      </View>
      {zeilen.map((z) => (
        <Tipp key={z.titel} disabled={z.aus} onPress={() => router.push(z.ziel)} style={{ minHeight: 72, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: F.linie, paddingVertical: 12 }}>
          <View style={{ flex: 1 }}><Text style={[T.fett, { fontSize: 20, lineHeight: 26 }, z.aus && { color: F.grau }]}>{z.titel}</Text><Text style={T.klein}>{z.text}</Text></View>
          {!z.aus && <Zeichen name="weiter" groesse={22} farbe={F.grau} />}
        </Tipp>
      ))}
    </Seite>
  );
}
