import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KONTEN_AN } from '@/config/konto';
import { MARKE } from '@/config/marke';
import { GEBAEUDE } from '@/content';
import { useKonto } from '@/konto/Konto';
import { tausend } from '@/lib/zahl';
import { offeneSzenen, werSteht } from '@/lesson/nachbarn';
import { einwohner, useStand } from '@/state/stand';
import { MiniMuenze, RundKnopf, Tipp, Zeichen, type Zeichenname } from '@/ui/Bausteine';
import { useOben, zurueck } from '@/ui/Seite';
import { Skyline, STUFENWORT } from '@/ui/Skyline';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, stil, T } from '@/ui/theme';

/** Übersicht: die eigene Stadt als Skyline, darunter alles, was man machen kann. */
export default function Mehr() {
  useThema();
  const { stand } = useStand(), { ich } = useKonto(), r = useSafeAreaInsets(), oben = useOben(), { width } = useWindowDimensions();
  const [wahl, setWahl] = useState<number>();
  const steht = GEBAEUDE.filter((g) => (stand.stufen[g.id] ?? 0) > 0).length, leute = einwohner(stand), kann = steht > 0;
  const haus = wahl === undefined ? undefined : GEBAEUDE[wahl], stufe = haus ? stand.stufen[haus.id] ?? 0 : 0;
  const gross = haus ? haus.name : `${tausend(leute)} ${leute === 1 ? 'Mensch' : 'Leute'}`, platz = Math.min(width, BREITE) - 44;
  const zuHaus = (i: number) => { const g = GEBAEUDE[i]; router.dismissTo({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } }); };
  const wackelt = stand.wackler.length;
  const schnell: { titel: string; label: string; zeichen: Zeichenname; ziel: Href; aus?: boolean; marke?: number }[] = [
    { titel: 'Üben', label: !kann ? 'Bunt gemischt üben, geht nach deiner ersten Lektion' : wackelt ? `Bunt gemischt üben, ${wackelt} ${wackelt === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : 'Bunt gemischt üben', zeichen: 'mischen', ziel: '/lektion/mix', aus: !kann, marke: wackelt },
    { titel: 'Mythen', label: 'Stimmt das? Geldmythen prüfen', zeichen: 'frage', ziel: '/mythos' },
    { titel: 'Deko', label: 'Deko kaufen', zeichen: 'baum', ziel: '/deko' },
    { titel: 'Teilen', label: 'Deine Stadt als Bild teilen', zeichen: 'teilen', ziel: '/bild' },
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
        <View style={{ marginHorizontal: -(width - platz) / 2 }}><Skyline leute={werSteht(stand)} stufen={stand.stufen} deko={stand.deko} wahl={wahl} onWahl={setWahl} onOeffnen={zuHaus} /></View>
        <View style={st.unter}>
          {haus ? <Tipp onPress={() => zuHaus(wahl!)} label={`${haus.name} in der Stadt ansehen`} style={st.pille}>
            <Text numberOfLines={1} style={[T.fett, { fontSize: 16, color: F.weiss, flexShrink: 1 }]}>{haus.thema}</Text><Zeichen name="weiter" groesse={18} farbe={F.weiss} />
          </Tipp> : <Text style={T.klein}>Wisch durch deine Straße.</Text>}
        </View>
        <View style={st.schnell}>
          {schnell.map((s) => (
            <View key={s.titel} style={{ flex: 1 }}><Tipp disabled={s.aus} onPress={() => router.push(s.ziel)} label={s.label} style={{ alignItems: 'center', gap: 8 }}>
              <View><View style={[st.rund, s.titel === 'Üben' && !s.aus && { backgroundColor: F.gruen }]}><Zeichen name={s.zeichen} groesse={26} farbe={s.aus ? F.grau : s.titel === 'Üben' ? F.schwarz : F.tinte} /></View>{!!s.marke && <View style={st.marke}><Text maxFontSizeMultiplier={1.1} style={[T.fett, { fontSize: 14, lineHeight: 18, color: F.weiss }]}>{s.marke}</Text></View>}</View>
              <Text numberOfLines={1} maxFontSizeMultiplier={1.3} style={[T.fett, { fontSize: 15, lineHeight: 20 }, s.aus && { color: F.grau }]}>{s.titel}</Text>
            </Tipp></View>
          ))}
        </View>
        <View style={st.liste}>
          {KONTEN_AN && !stand.konto && <Reihe zeichen="person" titel="Konto anlegen oder anmelden" ziel="/konto" />}
          {KONTEN_AN && stand.konto && <><Reihe zeichen="zug" titel="Freunde" marke={ich?.anfragen} ziel="/bahnhof" /><Reihe zeichen="person" titel="Dein Profil" ziel="/profil" /></>}
          <Reihe zeichen="leute" titel="Nachbarn" marke={offeneSzenen(stand).length} was="offene Fragen" ziel="/nachbarn" />
          <Reihe zeichen="flamme" titel="Deine Flamme" ziel="/flamme" />
          <Reihe zeichen="kleid" titel="Outfits" ziel="/outfits" />
          <Reihe zeichen="stern" titel="Abzeichen" ziel="/erfolge" />
          <Reihe zeichen="liste" titel="Im echten Leben" ziel="/missionen" />
          <Reihe zeichen="zeitung" titel="Stadtereignisse" ziel="/ereignisse" />
          <Reihe zeichen="buch" titel="Lexikon" ziel="/lexikon" />
        </View>
      </ScrollView>
    </View>
  );
}
/** Eine ruhige Zeile: Zeichen, Name, fertig. */
function Reihe({ zeichen, titel, ziel, marke, was = 'neue Anfragen' }: { was?: string; zeichen: Zeichenname; titel: string; ziel: Href; marke?: number }) {
  useThema();
  return (
    <Tipp onPress={() => router.push(ziel)} label={marke ? `${titel}, ${marke} ${was}` : titel} style={st.reihe}>
      <Zeichen name={zeichen} groesse={25} /><Text style={[T.fett, { flex: 1 }]}>{titel}</Text>
      {!!marke && <View style={st.zahl}><Text maxFontSizeMultiplier={1.2} style={[T.fett, { fontSize: 15, color: F.schwarz }]}>{marke}</Text></View>}
      <Zeichen name="weiter" groesse={18} farbe={F.grau} />
    </Tipp>
  );
}
const st = stil((F) => ({
  leiste: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', gap: 8 },
  geld: { minHeight: 44, borderRadius: 22, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: F.feld },
  unter: { minHeight: 56, justifyContent: 'center', alignItems: 'flex-start' },
  pille: { minHeight: 44, maxWidth: '100%', borderRadius: 22, paddingLeft: 18, paddingRight: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.tinte },
  schnell: { flexDirection: 'row', marginTop: 8, marginBottom: 6 },
  rund: { width: 60, height: 60, borderRadius: 30, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
  liste: { marginTop: 22, borderTopWidth: 1, borderColor: F.linie },
  reihe: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderColor: F.linie },
  zahl: { minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 8, backgroundColor: F.gelb, alignItems: 'center', justifyContent: 'center' },
  marke: { position: 'absolute', top: -3, right: -6, minWidth: 25, height: 25, borderRadius: 13, paddingHorizontal: 6, borderWidth: 2.5, borderColor: F.weiss, backgroundColor: F.tinte, alignItems: 'center', justifyContent: 'center' },
}));
