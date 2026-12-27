import { router, type Href } from 'expo-router';
import { Text, View } from 'react-native';
import { KONTEN_AN } from '@/config/konto';
import { MARKE } from '@/config/marke';
import { LEKTIONEN, LEXIKON, MYTHEN } from '@/content';
import { useKonto } from '@/konto/Konto';
import { ERFOLGE } from '@/state/erfolge';
import { einwohner, useStand } from '@/state/stand';
import { Zeile } from '@/ui/Bausteine';
import { BewegteFigur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

export default function Mehr() {
  useThema();
  const { stand } = useStand(), { ich } = useKonto();
  const kann = LEKTIONEN.length > 0 && Object.values(stand.stufen).some((s) => s > 0), leute = einwohner(stand);
  const mythen = Object.keys(stand.mythen).length;
  const zeilen: { titel: string; text: string; ziel: Href; aus?: boolean; marke?: number }[] = [
    ...(!KONTEN_AN ? [] : stand.konto ? [
      { titel: 'Bahnhof', text: 'Freunde besuchen und einladen', ziel: '/bahnhof' as const, marke: ich?.anfragen },
      { titel: 'Dein Profil', text: ich ? `@${ich.username}` : 'Avatar, Abzeichen, Sichtbarkeit', ziel: '/profil' as const },
    ] : [{ titel: 'Konto anlegen oder anmelden', text: 'Sichere deine Stadt und finde deine Freunde', ziel: '/konto' as const }]),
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
        <BewegteFigur auftritt="da" groesse={68} mimik={leute ? 'froh' : 'frech'} />
        <View style={{ flex: 1 }}><Text style={T.titel}>{leute ? `${leute} Leute wohnen hier.` : 'Noch wohnt hier niemand.'}</Text><Text style={T.neben}>{leute ? 'Mit jedem Können ziehen mehr ein.' : 'Bau das erste Gebäude, dann zieht jemand ein.'}</Text></View>
      </View>
      {zeilen.map((z) => (
        <Zeile key={z.titel} titel={z.titel} text={z.text} aus={z.aus} marke={z.marke} onPress={() => router.push(z.ziel)} />
      ))}
    </Seite>
  );
}
