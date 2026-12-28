import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KONTEN_AN } from '@/config/konto';
import { GEBAEUDE } from '@/content';
import { useKonto } from '@/konto/Konto';
import { Abzeichenwand, Zahlen } from '@/konto/ProfilTeile';
import { tausend } from '@/lib/zahl';
import { offeneSzenen, werSteht } from '@/lesson/nachbarn';
import { einwohner, useStand } from '@/state/stand';
import { RundKnopf, Tipp, Zeichen, type Zeichenname } from '@/ui/Bausteine';
import { Avatar } from '@/ui/Avatar';
import { Skyline, STUFENWORT } from '@/ui/Skyline';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, stil, T } from '@/ui/theme';

/** Das Profil: wer man ist, die eigene Stadt als Skyline, Freunde und alles Weitere. */
export default function Profil() {
  useThema();
  const { stand } = useStand(), { ich } = useKonto(), r = useSafeAreaInsets(), { width } = useWindowDimensions();
  const [wahl, setWahl] = useState<number>();
  const steht = GEBAEUDE.filter((g) => (stand.stufen[g.id] ?? 0) > 0).length, leute = einwohner(stand), kann = steht > 0;
  const haus = wahl === undefined ? undefined : GEBAEUDE[wahl], stufe = haus ? stand.stufen[haus.id] ?? 0 : 0;
  const gross = haus ? haus.name : `${tausend(leute)} ${leute === 1 ? 'Mensch' : 'Leute'}`, platz = Math.min(width, BREITE) - 44;
  const zuHaus = (i: number) => { const g = GEBAEUDE[i]; router.navigate({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } }); };
  const wackelt = stand.wackler.length;
  const schnell: { titel: string; label: string; zeichen: Zeichenname; ziel: Href; aus?: boolean; marke?: number }[] = [
    { titel: 'Freunde', label: ich?.anfragen ? `Freunde, ${ich.anfragen} neue Anfragen` : 'Freunde finden und besuchen', zeichen: 'leute', ziel: '/bahnhof', marke: ich?.anfragen },
    { titel: 'Üben', label: !kann ? 'Bunt gemischt üben, geht nach deiner ersten Lektion' : wackelt ? `Bunt gemischt üben, ${wackelt} ${wackelt === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : 'Bunt gemischt üben', zeichen: 'mischen', ziel: '/lektion/mix', aus: !kann, marke: wackelt },
    { titel: 'Mythen', label: 'Stimmt das? Geldmythen prüfen', zeichen: 'frage', ziel: '/mythos' },
    { titel: 'Teilen', label: 'Deine Stadt als Bild teilen', zeichen: 'teilen', ziel: '/bild' },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.leiste, { paddingTop: r.top + 10 }]}>
        {ich ? <View style={{ flex: 1 }}><Tipp onPress={() => router.push('/profil-bauen')} label={`${ich.anzeige}. Avatar und Namen ändern`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar a={ich.avatar} groesse={56} />
          <View style={{ flex: 1 }}><Text accessibilityRole="header" numberOfLines={1} style={T.titel}>{ich.anzeige}</Text><Zahlen follower={ich.follower} gefolgt={ich.gefolgt} /></View>
        </Tipp></View> : <Text accessibilityRole="header" style={[T.titel, { flex: 1 }]}>Dein Profil</Text>}
        <RundKnopf name="regler" label="Einstellungen" onPress={() => router.push('/einstellungen')} />
      </View>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 18, paddingBottom: 28 }}>
        {ich?.gesperrt && <Text style={[T.neben, { marginBottom: 14 }]}>Dein Konto ist für andere gerade unsichtbar, weil es gemeldet wurde. Lernen geht normal weiter.</Text>}
        <Text style={T.neben}>{haus ? haus.viertel.name : 'Deine Stadt'}</Text>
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
        {ich && ich.angeheftet.length > 0 && <View style={{ marginTop: 20 }}><Abzeichenwand ids={ich.angeheftet} oben={ich.angeheftet} /></View>}
        <View style={st.liste}>
          {KONTEN_AN && !stand.konto && <Reihe zeichen="person" titel="Konto anlegen oder anmelden" ziel="/konto" />}
          <Reihe zeichen="haus" titel="Nachbarn" marke={offeneSzenen(stand).length} was="offene Fragen" ziel="/nachbarn" />
          <Reihe zeichen="flamme" titel="Deine Flamme" ziel="/flamme" />
          <Reihe zeichen="kleid" titel="Outfits" ziel="/outfits" />
          <Reihe zeichen="stern" titel="Abzeichen" ziel="/erfolge" />
          <Reihe zeichen="zeitung" titel="Stadtereignisse" ziel="/ereignisse" />
          <Reihe zeichen="buch" titel="Lexikon" ziel="/lexikon" />
        </View>
      </ScrollView>
    </View>
  );
}
/** Eine ruhige Zeile: Zeichen, Name, fertig. */
function Reihe({ zeichen, titel, ziel, marke, was }: { was?: string; zeichen: Zeichenname; titel: string; ziel: Href; marke?: number }) {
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
  unter: { minHeight: 56, justifyContent: 'center', alignItems: 'flex-start' },
  pille: { minHeight: 44, maxWidth: '100%', borderRadius: 22, paddingLeft: 18, paddingRight: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.tinte },
  schnell: { flexDirection: 'row', marginTop: 8, marginBottom: 6 },
  rund: { width: 60, height: 60, borderRadius: 30, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
  liste: { marginTop: 22, borderTopWidth: 1, borderColor: F.linie },
  reihe: { minHeight: 62, flexDirection: 'row', alignItems: 'center', gap: 16, borderBottomWidth: 1, borderColor: F.linie },
  zahl: { minWidth: 28, height: 28, borderRadius: 14, paddingHorizontal: 8, backgroundColor: F.gelb, alignItems: 'center', justifyContent: 'center' },
  marke: { position: 'absolute', top: -3, right: -6, minWidth: 25, height: 25, borderRadius: 13, paddingHorizontal: 6, borderWidth: 2.5, borderColor: F.weiss, backgroundColor: F.tinte, alignItems: 'center', justifyContent: 'center' },
}));
