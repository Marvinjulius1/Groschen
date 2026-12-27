import { router } from 'expo-router';
import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { misch, zeichneDeko } from '@/city/zeichnen';
import { MARKE, PRO_OFFEN } from '@/config/marke';
import { DEKO, VIERTEL } from '@/content';
import type { Deko } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { useStand } from '@/state/stand';
import { MiniMuenze, Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { F, FARBE, T } from '@/ui/theme';

export default function DekoSeite() {
  const { stand } = useStand();
  return (
    <Seite titel="Deko für deine Stadt">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}><MiniMuenze groesse={24} /><Text style={T.titel}>{stand.groschen}</Text></View>
      <Text style={[T.neben, { marginBottom: 16 }]}>{MARKE.waehrung} verdienst du nur mit Lernen. Sie haben keinen echten Geldwert.</Text>
      {VIERTEL.map((v) => (
        <View key={v.id} style={{ marginTop: 14 }}>
          <Text accessibilityRole="header" style={[T.titel, { marginBottom: 6 }]}>{v.name}</Text>
          {DEKO.filter((d) => d.viertel === v.id).map((d) => <Zeile key={d.id} d={d} />)}
        </View>
      ))}
    </Seite>
  );
}
function Zeile({ d }: { d: Deko }) {
  const { stand, tu } = useStand(), g = useGefuehl();
  const da = stand.deko.includes(d.id), zu = d.pro && !PRO_OFFEN, fehlt = d.preis - stand.groschen, geht = !da && !zu && fehlt <= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie }}>
      <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: F.gruenHell, alignItems: 'center', justifyContent: 'center' }}><DekoBild d={d} /></View>
      <View style={{ flex: 1 }}><Text style={T.fett}>{d.name}</Text><Text style={T.klein}>{da ? 'Steht in deiner Stadt' : zu ? `Später in ${MARKE.pro}` : fehlt > 0 ? `Dir fehlen noch ${fehlt}` : d.pro ? `${MARKE.pro}, zum Testen offen` : 'Kannst du aufstellen'}</Text></View>
      {da ? <Tipp onPress={() => router.dismissTo({ pathname: '/stadt', params: { viertel: d.viertel } })} label={`${d.name} in der Stadt ansehen`} style={[knopf, { backgroundColor: F.gruenHell }]}><Text style={[T.fett, { fontSize: 16 }]}>Ansehen</Text></Tipp>
        : !zu && <Tipp disabled={!geht} onPress={() => { tu({ t: 'deko', id: d.id }); g.groschen(); }} label={`${d.name} für ${d.preis} ${MARKE.waehrung} aufstellen`} style={[knopf, { backgroundColor: geht ? F.tinte : F.feld }]}><MiniMuenze groesse={17} /><Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{d.preis}</Text></Tipp>}
    </View>
  );
}
const knopf = { minWidth: 78, height: 46, borderRadius: 23, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' } as const;
function DekoBild({ d }: { d: Deko }) {
  if (d.art === 'platz') return <Svg width={48} height={36} viewBox="0 0 48 36" aria-hidden><Path d="M24 6 L42 15 Q46 18 42 21 L28 29 Q24 31 20 29 L6 21 Q2 18 6 15 L20 7 Q24 5 24 6Z" fill={misch(FARBE[d.farbe], '#ffffff', 0.35)} /></Svg>;
  // Dieselbe Zeichnung wie in der Stadt, auf den Nullpunkt gerückt.
  const f = zeichneDeko(0, { ...d, ort: [0, 0] });
  return <Svg width={50} height={50} viewBox={d.art === 'ballon' ? '78 464 90 108' : d.art === 'brunnen' || d.art === 'bank' || d.art === 'beet' ? '99 532 48 48' : '102 526 42 44'} aria-hidden>{f.map((x, i) => <Path key={i} d={x.d} fill={x.f ?? 'none'} stroke={x.s} strokeWidth={x.sw} opacity={x.o} strokeLinecap="round" />)}</Svg>;
}
