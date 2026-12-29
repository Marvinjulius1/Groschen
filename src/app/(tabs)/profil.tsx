import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GEBAEUDE } from '@/content';
import { useKonto } from '@/konto/Konto';
import { Nachbarschaft } from '@/konto/Nachbarschaft';
import { Abzeichenwand } from '@/konto/ProfilTeile';
import { tausend } from '@/lib/zahl';
import { flammeAm } from '@/state/flamme';
import { heute } from '@/state/regeln';
import { einwohner, useStand } from '@/state/stand';
import { Reihe, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { Avatar } from '@/ui/Avatar';
import { Skyline, STUFENWORT } from '@/ui/Skyline';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, stil, T } from '@/ui/theme';

/** Das Profil: wer man ist, die eigene Stadt als Skyline, echte Nachbarn und alles Weitere. */
export default function Profil() {
  useThema();
  const { stand } = useStand(), { ich } = useKonto(), r = useSafeAreaInsets(), { width } = useWindowDimensions();
  const [wahl, setWahl] = useState<number>();
  const steht = GEBAEUDE.filter((g) => (stand.stufen[g.id] ?? 0) > 0).length, leute = einwohner(stand), kann = steht > 0;
  const haus = wahl === undefined ? undefined : GEBAEUDE[wahl], stufe = haus ? stand.stufen[haus.id] ?? 0 : 0;
  const gross = haus ? haus.name : `${tausend(leute)} ${leute === 1 ? 'Mensch' : 'Leute'}`, platz = Math.min(width, BREITE) - 44;
  const zuHaus = (i: number) => { const g = GEBAEUDE[i]; router.navigate({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } }); };
  const wackelt = stand.wackler.length, reihe = flammeAm(stand.flamme, heute()).reihe;
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <View style={[st.leiste, { paddingTop: r.top + 10 }]}>
        {ich ? <View style={{ flex: 1 }}><Tipp onPress={() => router.push('/profil-bauen')} label={`${ich.anzeige}. Avatar und Namen ändern`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar a={{ ...ich.avatar, zubehoer: stand.traegt }} groesse={48} />
          <View style={{ flex: 1 }}><Text accessibilityRole="header" numberOfLines={1} style={T.titel}>{ich.anzeige}</Text><Text numberOfLines={1} style={T.neben}>@{ich.username}</Text></View>
        </Tipp></View> : <Text accessibilityRole="header" style={[T.titel, { flex: 1 }]}>Dein Profil</Text>}
        <RundKnopf name="regler" label="Einstellungen" onPress={() => router.push('/einstellungen')} />
      </View>
      <ScrollView style={{ width: '100%', maxWidth: BREITE }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ paddingHorizontal: 22, paddingTop: 10, paddingBottom: 32 }}>
        {ich?.gesperrt && <Text style={[T.neben, { marginBottom: 14 }]}>Dein Konto ist für andere gerade unsichtbar, weil es gemeldet wurde. Lernen geht normal weiter.</Text>}
        <Text style={T.neben}>{haus ? haus.viertel.name : 'Deine Stadt'}</Text>
        <View accessibilityLiveRegion="polite">
          <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: passend(gross, platz, 36, 22), lineHeight: 44, letterSpacing: -0.9 }]}>{gross}</Text>
          <Text numberOfLines={1} style={[T.fett, { color: F.grau, fontSize: 16 }]}>{haus ? STUFENWORT[stufe] : kann ? `${steht} von ${GEBAEUDE.length} Gebäuden ${steht === 1 ? 'steht' : 'stehen'}` : 'Bau dein erstes Haus.'}</Text>
        </View>
        <View style={{ marginHorizontal: -(width - platz) / 2 }}><Skyline stufen={stand.stufen} deko={stand.deko} wahl={wahl} onWahl={setWahl} onOeffnen={zuHaus} /></View>
        <View style={[st.unter, !haus && { minHeight: 14 }]}>
          {haus ? <Tipp onPress={() => zuHaus(wahl!)} label={`${haus.name} in der Stadt ansehen`} style={st.pille}>
            <Text numberOfLines={1} style={[T.fett, { fontSize: 16, color: F.weiss, flexShrink: 1 }]}>{haus.thema}</Text><Zeichen name="weiter" groesse={18} farbe={F.weiss} />
          </Tipp> : null}
        </View>
        <Nachbarschaft />
        <Titel text="Lernen" />
        <Reihe zeichen="mischen" titel="Üben" aus={!kann} wert={wackelt ? `${wackelt} offen` : undefined} label={!kann ? 'Bunt gemischt üben, geht nach deiner ersten Lektion' : wackelt ? `Bunt gemischt üben, ${wackelt} ${wackelt === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : 'Bunt gemischt üben'} onPress={() => router.push('/lektion/mix')} />
        <Reihe zeichen="frage" titel="Geldmythen" onPress={() => router.push('/mythos')} />
        <Reihe zeichen="zeitung" titel="Stadtereignisse" onPress={() => router.push('/ereignisse')} />
        <Reihe zeichen="buch" titel="Lexikon" onPress={() => router.push('/lexikon')} />
        <Titel text="Fortschritt" />
        <Reihe zeichen="stern" titel="Abzeichen" onPress={() => router.push('/erfolge')} />
        <Reihe zeichen="flamme" titel="Flamme" wert={reihe ? (reihe === 1 ? '1 Tag' : `${reihe} Tage`) : undefined} onPress={() => router.push('/flamme')} />
        <Reihe zeichen="teilen" titel="Stadt als Bild teilen" onPress={() => router.push('/bild')} />
        {ich && ich.angeheftet.length > 0 && <View style={{ marginTop: 20 }}><Abzeichenwand ids={ich.angeheftet} oben={ich.angeheftet} /></View>}
      </ScrollView>
    </View>
  );
}
const Titel = ({ text }: { text: string }) => { useThema(); return <Text accessibilityRole="header" style={[T.titel, { marginTop: 30, marginBottom: 4 }]}>{text}</Text>; };
const st = stil((F) => ({
  leiste: { width: '100%', maxWidth: BREITE, paddingHorizontal: 22, paddingBottom: 12, flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderColor: F.linie },
  unter: { minHeight: 48, justifyContent: 'center', alignItems: 'flex-start' },
  pille: { minHeight: 44, maxWidth: '100%', borderRadius: 14, paddingLeft: 18, paddingRight: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.tinte },
}));
