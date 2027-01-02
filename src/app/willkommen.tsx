import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MARKE } from '@/config/marke';
import type { Mimik } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { KONTEN_AN } from '@/config/konto';
import { useStand } from '@/state/stand';
import { startViertel, ZIELE } from '@/state/ziel';
import { Knopf, Tipp } from '@/ui/Bausteine';
import { BewegteFigur, type Auftritt } from '@/ui/Figur';
import { useThema } from '@/ui/Thema';
import { BREITE, F, T } from '@/ui/theme';

const SEITEN: { titel: string; text: string; knopf: string; mimik: Mimik; auftritt: Auftritt; grund: 'gelbHell' | 'gruenHell' | 'blauHell'; frage?: boolean; /** Hier wählt man sein Ziel. */ ziel?: boolean }[] = [
  { titel: `Hi, ich bin ${MARKE.figur}.`, text: 'Ich erkläre dir Geld. So, dass es hängen bleibt.', knopf: 'Hi', mimik: 'frech', auftritt: 'faellt', grund: 'gelbHell' },
  { titel: 'Verstanden? Dann falle ich.', text: 'Auf deinem Vertrag stehen 1.200 Euro im Monat. Kommt alles auf deinem Konto an?', knopf: 'Weiter', frage: true, mimik: 'froh', auftritt: 'da', grund: 'gruenHell' },
  { titel: 'Was steht bei dir an?', text: 'Damit fangen wir an. Ändern kannst du es jederzeit.', knopf: '', ziel: true, mimik: 'frech', auftritt: 'da', grund: 'gelbHell' },
  { titel: 'Dein Wissen baut eine Stadt.', text: 'Jede Lektion ein Haus. Nach den ersten drei wächst dein Bahnhof.', knopf: 'Zur Stadt', mimik: 'neutral', auftritt: 'faellt', grund: 'blauHell' },
];
export default function Willkommen() {
  useThema();
  const [i, setI] = useState(0), [falls, setFalls] = useState(0), [antwort, setAntwort] = useState<'ja' | 'nein'>();
  const { stand, tu } = useStand(), ziel = stand.einstellungen.ziel, mitZiel = i === SEITEN.length - 1 && ziel && ziel !== 'alles', g = useGefuehl(), r = useSafeAreaInsets();
  const s = SEITEN[i];
  const weiter = () => {
    if (i < SEITEN.length - 1) { setI(i + 1); setFalls(0); return; }
    tu({ t: 'begruesst' }); router.replace('/stadt');
  };
  const offen = s.frage && !antwort, kippt = s.frage && antwort === 'ja' && !falls;
  const sage = (a: 'ja' | 'nein') => { setAntwort(a); if (a === 'nein') { setFalls(falls + 1); g.groschen(); } else g.tipp(); };
  return (
    <View style={{ flex: 1, backgroundColor: F[s.grund], alignItems: 'center' }}>
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', overflow: 'hidden', width: '100%', paddingTop: r.top }}>
        <Tipp label={`${MARKE.figur} fallen lassen`} onPress={() => { setFalls(falls + 1); g.groschen(); }}>
          {/* Sonst fängt die Figur den Tipp selbst ab und fällt nicht. */}
          <View pointerEvents="none"><BewegteFigur key={`${i}-${falls}-${kippt}`} auftritt={kippt ? 'kante' : falls ? 'faellt' : s.auftritt} hoehe={460} groesse={230} mimik={kippt ? 'denkt' : falls ? 'froh' : s.frage ? 'frech' : s.mimik} /></View>
        </Tipp>
      </View>
      <View style={{ width: '100%', maxWidth: BREITE, backgroundColor: F.weiss, borderTopLeftRadius: 38, borderTopRightRadius: 38, paddingHorizontal: 24, paddingTop: 34, paddingBottom: Math.max(r.bottom, 22) + 8, gap: 12 }}>
        <Text accessibilityRole="header" style={[T.gross, { fontSize: 38, lineHeight: 42 }]}>{!s.frage ? s.titel : !antwort ? 'Gleich eine Frage.' : antwort === 'nein' ? `${MARKE.figur} gefallen.` : 'Nicht ganz.'}</Text>
        <Text style={[T.text, { minHeight: 56, marginBottom: 14 }]} accessibilityLiveRegion="polite">{antwort && s.frage ? 'Vorher gehen Beiträge ab, zum Beispiel für die Krankenversicherung. Was übrig bleibt, heißt netto.' : mitZiel ? `Los geht es mit „${startViertel(ziel).name}“. Nach den ersten drei Häusern wächst dein Bahnhof.` : s.text}</Text>
        {s.ziel ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{ZIELE.map((z) => <View key={z.id} style={{ width: '48%', flexGrow: 1 }}><Tipp label={`${z.name}. ${z.text}`} onPress={() => { g.tipp(); tu({ t: 'ziel', ziel: z.id }); weiter(); }} style={{ minHeight: 64, borderRadius: 16, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8 }}><Text maxFontSizeMultiplier={1.2} style={T.fett}>{z.name}</Text></Tipp></View>)}</View>
          : offen ? <><Knopf text="Ja, alles" art="leise" onPress={() => sage('ja')} /><Knopf text="Nein, etwas weniger" art="leise" onPress={() => sage('nein')} /></> : <Knopf text={s.knopf} onPress={weiter} />}
        {i === 0 && KONTEN_AN && <Knopf art="leise" text="Ich habe schon ein Konto" onPress={() => router.push({ pathname: '/konto', params: { schonda: '1' } })} />}
        {i === SEITEN.length - 1 && KONTEN_AN && <Knopf art="leise" text="Gleich ein Konto anlegen" onPress={() => router.push('/konto')} />}
        <View style={{ height: 24, flexDirection: 'row', gap: 7, justifyContent: 'center', alignItems: 'center' }} accessible accessibilityLabel={`Seite ${i + 1} von ${SEITEN.length}`}>
          {SEITEN.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 7, height: 7, borderRadius: 4, backgroundColor: k === i ? F.tinte : F.matt }} />)}
        </View>
      </View>
    </View>
  );
}
