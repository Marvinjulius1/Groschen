import { Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { zeichneDeko } from '@/city/zeichnen';
import { MARKE } from '@/config/marke';
import { DEKO, VIERTEL } from '@/content';
import type { Deko } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { useStand } from '@/state/stand';
import { MiniMuenze, Tipp } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { F, FARBE, T } from '@/ui/theme';

export default function DekoSeite() {
  const { stand, tu } = useStand(), g = useGefuehl();
  return (
    <Seite titel="Deko für deine Stadt">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}><MiniMuenze groesse={24} /><Text style={T.titel}>{stand.groschen}</Text></View>
      <Text style={[T.neben, { marginBottom: 16 }]}>{MARKE.waehrung} verdienst du nur mit Lernen. Sie haben keinen echten Geldwert.</Text>
      {DEKO.map((d) => {
        const da = stand.deko.includes(d.id), fehlt = d.preis - stand.groschen, geht = !da && !d.pro && fehlt <= 0;
        const ort = VIERTEL.find((v) => v.id === d.viertel)?.name;
        return (
          <View key={d.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie }}>
            <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: F.gruenHell, alignItems: 'center', justifyContent: 'center' }}><DekoBild d={d} /></View>
            <View style={{ flex: 1 }}><Text style={T.fett}>{d.name}</Text><Text style={T.klein}>{da ? `Steht in ${ort}` : d.pro ? `Später in ${MARKE.pro}` : fehlt > 0 ? `Dir fehlen noch ${fehlt}` : `Für ${ort}`}</Text></View>
            {!d.pro && !da && <Tipp disabled={!geht} onPress={() => { tu({ t: 'deko', id: d.id }); g.groschen(); }} label={`${d.name} für ${d.preis} ${MARKE.waehrung} aufstellen`} style={{ minWidth: 78, height: 46, borderRadius: 23, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: geht ? F.tinte : F.feld }}><MiniMuenze groesse={17} /><Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{d.preis}</Text></Tipp>}
          </View>
        );
      })}
    </Seite>
  );
}
function DekoBild({ d }: { d: Deko }) {
  if (d.art === 'platz' || d.art === 'brunnen') return (
    <Svg width={48} height={36} viewBox="0 0 48 36" aria-hidden><Path d="M24 6 L42 15 Q46 18 42 21 L28 29 Q24 31 20 29 L6 21 Q2 18 6 15 L20 7 Q24 5 24 6Z" fill={d.art === 'platz' ? '#6C99F9' : '#FFFFFF'} />{d.art === 'brunnen' && <Path d="M12 18 a12 6 0 1 0 24 0 a12 6 0 1 0 -24 0 M24 18 V4" fill={FARBE[d.farbe]} stroke="#7FA6FF" strokeWidth={3} strokeLinecap="round" />}</Svg>
  );
  // Dieselbe Zeichnung wie in der Stadt, auf den Nullpunkt gerückt.
  const f = zeichneDeko(0, { ...d, ort: [0, 0] });
  return <Svg width={50} height={50} viewBox="102 526 42 44" aria-hidden>{f.map((x, i) => <Path key={i} d={x.d} fill={x.f ?? 'none'} stroke={x.s} strokeWidth={x.sw} opacity={x.o} strokeLinecap="round" />)}</Svg>;
}
