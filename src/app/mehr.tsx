import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KONTEN_AN } from '@/config/konto';
import { MARKE } from '@/config/marke';
import { GEBAEUDE, LEXIKON } from '@/content';
import { useKonto } from '@/konto/Konto';
import { ERFOLGE } from '@/state/erfolge';
import { einwohner, useStand } from '@/state/stand';
import { MiniMuenze, RundKnopf, Scheibe, Tipp, Zeichen, Zeile, type Zeichenname } from '@/ui/Bausteine';
import { useOben, zurueck } from '@/ui/Seite';
import { Skyline, STUFENWORT } from '@/ui/Skyline';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, stil, T } from '@/ui/theme';

const tausend = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '.');
/** Übersicht: die eigene Stadt als Skyline, darunter alles, was man machen kann. */
export default function Mehr() {
  useThema();
  const { stand } = useStand(), { ich } = useKonto(), r = useSafeAreaInsets(), oben = useOben(), { width } = useWindowDimensions();
  const [wahl, setWahl] = useState<number>();
  const steht = GEBAEUDE.filter((g) => (stand.stufen[g.id] ?? 0) > 0).length, leute = einwohner(stand), kann = steht > 0;
  const haus = wahl === undefined ? undefined : GEBAEUDE[wahl], stufe = haus ? stand.stufen[haus.id] ?? 0 : 0;
  const gross = haus ? haus.name : `${tausend(leute)} ${leute === 1 ? 'Mensch' : 'Leute'}`, platz = Math.min(width, BREITE) - 44;
  const zuHaus = (i: number) => { const g = GEBAEUDE[i]; router.dismissTo({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } }); };
  const wackelt = stand.wackler.length, erledigt = stand.missionen.length;
  const schnell: { titel: string; label: string; zeichen: Zeichenname; farbe: string; ziel: Href; aus?: boolean; marke?: number }[] = [
    { titel: 'Üben', label: !kann ? 'Bunt gemischt üben, geht nach deiner ersten Lektion' : wackelt ? `Bunt gemischt üben, ${wackelt} ${wackelt === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : 'Bunt gemischt üben', zeichen: 'mischen', farbe: F.gruen, ziel: '/lektion/mix', aus: !kann, marke: wackelt },
    { titel: 'Mythen', label: 'Stimmt das? Geldmythen prüfen', zeichen: 'frage', farbe: F.koralle, ziel: '/mythos' },
    { titel: 'Rechner', label: 'Rechner', zeichen: 'rechner', farbe: F.blau, ziel: '/rechner' },
    { titel: 'Deko', label: 'Deko kaufen', zeichen: 'baum', farbe: F.gelb, ziel: '/deko' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.leiste, { paddingTop: oben }]}>
        <View style={{ marginLeft: -10, flex: 1, alignItems: 'flex-start' }}><RundKnopf name="zu" label="Schließen" onPress={zurueck} leer /></View>
        <Tipp onPress={() => router.push('/deko')} label={`${stand.groschen} ${MARKE.waehrung}, Deko ansehen`} style={st.geld}><MiniMuenze /><Text maxFontSizeMultiplier={1.4} style={T.fett}>{tausend(stand.groschen)}</Text></Tipp>
        <RundKnopf name="regler" label="Einstellungen" onPress={() => router.push('/einstellungen')} />
      </View>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 12, paddingBottom: r.bottom + 32 }}>
        <Text accessibilityRole="header" style={T.neben}>{haus ? haus.viertel.name : 'Deine Stadt'}</Text>
        <View accessibilityLiveRegion="polite">
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: passend(gross, platz, 50, 24), lineHeight: 60, letterSpacing: -1.4 }]}>{gross}</Text>
          <Text numberOfLines={1} style={[T.fett, { color: haus ? (stufe ? F.gruenText : F.grau) : kann ? F.gruenText : F.grau }]}>{haus ? STUFENWORT[stufe] : kann ? `${steht} von ${GEBAEUDE.length} Gebäuden ${steht === 1 ? 'steht' : 'stehen'}` : 'Bau dein erstes Haus.'}</Text>
        </View>
        <View style={{ marginHorizontal: -(width - platz) / 2 }}><Skyline stufen={stand.stufen} deko={stand.deko} wahl={wahl} onWahl={setWahl} onOeffnen={zuHaus} /></View>
        <View style={st.unter}>
          {haus ? <Tipp onPress={() => zuHaus(wahl!)} label={`${haus.name} in der Stadt ansehen`} style={st.pille}>
            <Text numberOfLines={1} style={[T.fett, { fontSize: 16, color: F.weiss, flexShrink: 1 }]}>{haus.thema}</Text><Zeichen name="weiter" groesse={18} farbe={F.weiss} />
          </Tipp> : <Text style={T.klein}>Wisch durch deine Straße.</Text>}
        </View>
        <View style={st.schnell}>
          {schnell.map((s) => (
            <View key={s.titel} style={{ flex: 1 }}><Tipp disabled={s.aus} onPress={() => router.push(s.ziel)} label={s.label} style={{ alignItems: 'center', gap: 8 }}>
              <View><Scheibe zeichen={s.zeichen} farbe={s.farbe} groesse={width < 360 ? 54 : 62} aus={s.aus} />{!!s.marke && <View style={st.marke}><Text maxFontSizeMultiplier={1.1} style={[T.fett, { fontSize: 14, lineHeight: 18, color: F.weiss }]}>{s.marke}</Text></View>}</View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[T.fett, { fontSize: 15, lineHeight: 20 }, s.aus && { color: F.grau }]}>{s.titel}</Text>
            </Tipp></View>
          ))}
        </View>
        {KONTEN_AN && <>
          <Text accessibilityRole="header" style={st.abschnitt}>Freunde</Text>
          {stand.konto ? <>
            <Zeile zeichen="zug" farbe="blau" titel="Bahnhof" text="Freunde besuchen und einladen" marke={ich?.anfragen} onPress={() => router.push('/bahnhof')} />
            <Zeile zeichen="person" farbe="gruen" titel="Dein Profil" text={ich ? `@${ich.username}` : 'Avatar, Abzeichen, Sichtbarkeit'} onPress={() => router.push('/profil')} />
          </> : <Zeile zeichen="person" farbe="blau" titel="Konto anlegen oder anmelden" text="Sichere deine Stadt und finde deine Freunde" onPress={() => router.push('/konto')} />}
        </>}
        <Text accessibilityRole="header" style={st.abschnitt}>Dein Wissen</Text>
        <Zeile zeichen="stern" farbe="gelb" titel="Abzeichen" text="Was du schon draufhast" wert={`${Object.keys(stand.erfolge).length} von ${ERFOLGE.length}`} onPress={() => router.push('/erfolge')} />
        <Zeile zeichen="liste" farbe="gruen" titel="Im echten Leben" text="Kleine Schritte" wert={erledigt ? `${erledigt} erledigt` : undefined} onPress={() => router.push('/missionen')} />
        <Zeile zeichen="buch" farbe="koralle" titel="Lexikon" text="Einfach erklärt" wert={`${LEXIKON.length} Wörter`} onPress={() => router.push('/lexikon')} />
      </ScrollView>
    </View>
  );
}
const st = stil((F) => ({
  leiste: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 },
  geld: { minHeight: 44, borderRadius: 22, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: F.feld },
  unter: { minHeight: 56, justifyContent: 'center', alignItems: 'flex-start' },
  pille: { minHeight: 44, maxWidth: '100%', borderRadius: 22, paddingLeft: 18, paddingRight: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.tinte },
  schnell: { flexDirection: 'row', marginTop: 8, marginBottom: 6 },
  marke: { position: 'absolute', top: -3, right: -6, minWidth: 25, height: 25, borderRadius: 13, paddingHorizontal: 6, borderWidth: 2.5, borderColor: F.weiss, backgroundColor: F.tinte, alignItems: 'center', justifyContent: 'center' },
  abschnitt: { ...T.titel, color: F.tinte, marginTop: 26, marginBottom: 6 },
}));
