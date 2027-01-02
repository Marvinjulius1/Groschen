import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GEBAEUDE } from '@/content';
import { useKonto } from '@/konto/Konto';
import { Nachbarschaft } from '@/konto/Nachbarschaft';
import { Abzeichenwand } from '@/konto/ProfilTeile';
import { tausend } from '@/lib/zahl';
import { freieAufgaben } from '@/state/erfolge';
import { flammeAm } from '@/state/flamme';
import { heute } from '@/state/regeln';
import { einwohner, useStand } from '@/state/stand';
import { Knopf, Reihe, RundKnopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { Avatar } from '@/ui/Avatar';
import { Figur } from '@/ui/Figur';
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
  const gross = haus ? haus.name : `${tausend(leute)} ${leute === 1 ? 'Mensch' : 'Leute'}`, platz = Math.min(width, BREITE) - 96;
  const zuHaus = (i: number) => { const g = GEBAEUDE[i]; router.navigate({ pathname: '/stadt', params: { viertel: g.viertel.id, haus: g.id } }); };
  const wackelt = stand.wackler.length, reihe = flammeAm(stand.flamme, heute()).reihe;
  const abzeichen = Object.keys(stand.erfolge).length, frei = freieAufgaben(stand).length, ichBild = ich ? { ...ich.avatar, zubehoer: stand.traegt } : undefined;
  return (
    <View style={{ flex: 1, backgroundColor: F.weiss, alignItems: 'center' }}>
      <ScrollView style={{ width: '100%' }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{ alignItems: 'center', paddingBottom: 32 }}>
        {/* Oben die eigene Stadt. Über die Dächer hüpft die Münze, die man sich selbst gebaut hat. */}
        <View style={{ width: '100%', backgroundColor: F.blauHell, paddingTop: r.top + 10 }}>
          <View style={{ width: '100%', maxWidth: BREITE, alignSelf: 'center', paddingHorizontal: 22, flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <View accessibilityLiveRegion="polite" style={{ flex: 1 }}>
              <Text style={T.neben}>{haus ? haus.viertel.name : 'Deine Stadt'}</Text>
              <Text accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: passend(gross, platz, 32, 21), lineHeight: 40, letterSpacing: -0.7 }]}>{gross}</Text>
              <Text numberOfLines={1} style={[T.fett, { color: F.grau, fontSize: 16 }]}>{haus ? STUFENWORT[stufe] : kann ? `${steht} von ${GEBAEUDE.length} Gebäuden ${steht === 1 ? 'steht' : 'stehen'}` : 'Bau dein erstes Haus.'}</Text>
            </View>
            <RundKnopf name="regler" label="Einstellungen" onPress={() => router.push('/einstellungen')} />
          </View>
          <Skyline figur={ichBild} stufen={stand.stufen} deko={stand.deko} wahl={wahl} onWahl={setWahl} onOeffnen={zuHaus} />
        </View>
        <View style={{ width: '100%', maxWidth: BREITE, paddingHorizontal: 22 }}>
        {haus && <View style={{ alignItems: 'center', marginTop: 14 }}><Tipp onPress={() => zuHaus(wahl!)} label={`${haus.name} in der Stadt ansehen`} style={st.pille}>
          <Text numberOfLines={1} style={[T.fett, { fontSize: 16, color: F.weiss, flexShrink: 1 }]}>{haus.thema}</Text><Zeichen name="weiter" groesse={18} farbe={F.weiss} />
        </Tipp></View>}
        <View style={{ alignItems: 'center', gap: 12, marginTop: 24 }}>
          {ichBild ? <Tipp onPress={() => router.push('/profil-bauen')} label="Deinen Groschen ändern"><Avatar a={ichBild} groesse={116} /><View style={st.stift}><Zeichen name="stift" groesse={18} farbe={F.weiss} /></View></Tipp> : <Tipp onPress={() => router.navigate('/shop?bereich=kleidung')} label="Deinen Groschen anziehen"><Figur groesse={104} mimik="froh" /></Tipp>}
          <Text numberOfLines={1} adjustsFontSizeToFit style={[T.gross, { fontSize: 26, lineHeight: 33 }]}>{ich ? `@${ich.username}` : 'Dein Groschen'}</Text>
          <View style={{ flexDirection: 'row', alignSelf: 'stretch' }}>
            {ich && <Zahl n={ich.gefolgt} was="Hinzugefügt" onPress={() => router.push('/bahnhof')} />}
            {ich && <Zahl n={ich.follower} was="Besucher" onPress={() => router.push('/bahnhof')} />}
            <Zahl n={abzeichen} was="Abzeichen" onPress={() => router.push('/erfolge')} />
          </View>
          {ich?.gesperrt && <Text style={[T.neben, { textAlign: 'center' }]}>Dein Konto ist für andere gerade unsichtbar, weil es gemeldet wurde. Lernen geht normal weiter.</Text>}
          {ich && <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
            <Knopf text="Nachbarn hinzufügen" style={{ flex: 1 }} onPress={() => router.push('/einladen')} />
            <Tipp onPress={() => router.push('/einladen')} label="Deinen QR-Code zeigen" style={st.qr}><Zeichen name="qr" /></Tipp>
          </View>}
        </View>
        {ich && ich.angeheftet.length > 0 && <View style={{ marginTop: 26 }}><Abzeichenwand ids={ich.angeheftet} oben={ich.angeheftet} /></View>}
        <Nachbarschaft />
        <Titel text="Lernen" />
        <Reihe zeichen="mischen" titel="Üben" aus={!kann} wert={wackelt ? `${wackelt} offen` : undefined} label={!kann ? 'Bunt gemischt üben, geht nach deiner ersten Lektion' : wackelt ? `Bunt gemischt üben, ${wackelt} ${wackelt === 1 ? 'Frage wackelt' : 'Fragen wackeln'} noch` : 'Bunt gemischt üben'} onPress={() => router.push('/lektion/mix')} />
        <Reihe zeichen="zeitung" titel="Stadtereignisse" onPress={() => router.push('/ereignisse')} />
        <Reihe zeichen="blatt" titel="Spickzettel" wert={kann ? String(steht) : undefined} onPress={() => router.push('/spickzettel')} />
        <Reihe zeichen="buch" titel="Lexikon" onPress={() => router.push('/lexikon')} />
        <Titel text="Fortschritt" />
        <Reihe zeichen="stern" titel="Abzeichen" wert={frei ? `${frei} möglich` : undefined} label={frei ? `Abzeichen, ${frei} ${frei === 1 ? 'Sonderaufgabe' : 'Sonderaufgaben'} möglich` : 'Abzeichen'} onPress={() => router.push('/erfolge')} />
        <Reihe zeichen="flamme" titel="Flamme" wert={reihe ? (reihe === 1 ? '1 Tag' : `${reihe} Tage`) : undefined} onPress={() => router.push('/flamme')} />
        <Reihe zeichen="teilen" titel="Stadt teilen" onPress={() => router.push('/bild')} />
        </View>
      </ScrollView>
    </View>
  );
}
const Titel = ({ text }: { text: string }) => { useThema(); return <Text accessibilityRole="header" style={[T.titel, { marginTop: 30, marginBottom: 4 }]}>{text}</Text>; };
const Zahl = ({ n, was, onPress }: { n: number; was: string; onPress: () => void }) => { useThema(); return <View style={{ flex: 1 }}><Tipp onPress={onPress} label={`${was}: ${n}`} style={{ minHeight: 50, alignItems: 'center', justifyContent: 'center' }}><Text style={T.titel}>{n}</Text><Text style={T.klein}>{was}</Text></Tipp></View>; };
const st = stil((F) => ({
  pille: { minHeight: 44, maxWidth: '100%', borderRadius: 14, paddingLeft: 18, paddingRight: 13, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: F.tinte },
  stift: { position: 'absolute', right: -2, bottom: 2, width: 36, height: 36, borderRadius: 18, borderWidth: 3, borderColor: F.weiss, backgroundColor: F.tinte, alignItems: 'center', justifyContent: 'center' },
  qr: { width: 54, height: 54, borderRadius: 14, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'center' },
}));
