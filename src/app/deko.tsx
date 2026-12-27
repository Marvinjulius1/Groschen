import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useMemo } from 'react';
import { Zeichnung } from '@/city/Bild';
import { DREHT, misch, welt, mitte, ortVon, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneRad, type Flaeche } from '@/city/zeichnen';
import { MARKE, PRO_OFFEN } from '@/config/marke';
import { DEKO, gebaeude, VIERTEL } from '@/content';
import type { Deko } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { viertelFertig } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Knopf, MiniMuenze, Tipp } from '@/ui/Bausteine';
import { Figur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

export default function DekoSeite() {
  useThema();
  const { stand } = useStand();
  // Nur fertige Viertel bekommen Deko. Was jemand schon gekauft hat, bleibt immer zu sehen.
  const zeigt = VIERTEL.map((v) => ({ v, liste: DEKO.filter((d) => d.viertel === v.id && (viertelFertig(stand.stufen, v.id) || stand.deko.includes(d.id))) })).filter((x) => x.liste.length);
  const naechstes = VIERTEL.find((v) => !viertelFertig(stand.stufen, v.id)), fehlen = naechstes?.gebaeude.filter((g) => !(stand.stufen[g.id] > 0)).length ?? 0;
  return (
    <Seite titel="Deko für deine Stadt">
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}><MiniMuenze groesse={24} /><Text style={T.titel}>{stand.groschen}</Text></View>
      <Text style={[T.neben, { marginBottom: 16 }]}>{MARKE.waehrung} verdienst du nur mit Lernen. Sie haben keinen echten Geldwert.</Text>
      {naechstes && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.gelbHell, borderRadius: 28, padding: 18 }}>
        <Figur groesse={58} mimik="frech" schatten={false} />
        <View style={{ flex: 1, gap: 3 }}><Text style={T.fett}>{zeigt.length ? `Als Nächstes: ${naechstes.name}` : 'Erst bauen, dann schmücken.'}</Text><Text style={T.neben}>{`Noch ${fehlen} Gebäude, dann gibt es Deko für ${naechstes.name}.`}</Text></View>
      </View>}
      {!zeigt.length && <Knopf text="Zur Stadt" onPress={() => router.dismissTo('/stadt')} style={{ marginTop: 16 }} />}
      {zeigt.map(({ v, liste }) => (
        <View key={v.id} style={{ marginTop: 22 }}>
          <Text accessibilityRole="header" style={[T.titel, { marginBottom: 6 }]}>{v.name}</Text>
          {liste.map((d) => <Zeile key={d.id} d={d} />)}
        </View>
      ))}
    </Seite>
  );
}
function Zeile({ d }: { d: Deko }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl();
  const da = stand.deko.includes(d.id), zu = d.pro && !PRO_OFFEN, fehlt = d.preis - stand.groschen;
  const haus = gebaeude(d.haus), geht = !da && !zu && fehlt <= 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie }}>
      <View style={{ width: 68, height: 68, borderRadius: 22, backgroundColor: '#D6F5E1', alignItems: 'center', justifyContent: 'center' }}><DekoBild d={d} /></View>
      <View style={{ flex: 1 }}><Text style={T.fett}>{d.name}</Text><Text style={T.klein}>{da ? 'Steht in deiner Stadt' : zu ? `Später in ${MARKE.pro}` : fehlt > 0 ? `Dir fehlen noch ${fehlt}` : d.pro ? `${MARKE.pro}, zum Testen offen` : haus ? `Für das Dach: ${haus.name}` : 'Kannst du aufstellen'}</Text></View>
      {da ? <Tipp onPress={() => router.dismissTo({ pathname: '/stadt', params: { viertel: d.viertel, haus: d.haus } })} label={`${d.name} in der Stadt ansehen`} style={[knopf, { backgroundColor: F.gruenHell }]}><Text style={[T.fett, { fontSize: 16 }]}>Ansehen</Text></Tipp>
        : !zu && <Tipp disabled={!geht} onPress={() => { tu({ t: 'deko', id: d.id }); g.groschen(); }} label={`${d.name} für ${d.preis} ${MARKE.waehrung} aufstellen`} style={[knopf, { backgroundColor: geht ? F.tinte : F.feld }]}><MiniMuenze groesse={17} /><Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{d.preis}</Text></Tipp>}
    </View>
  );
}
const knopf = { minWidth: 78, height: 46, borderRadius: 23, paddingHorizontal: 13, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' } as const;
/** Ausschnitt je Art: halbe Breite und wie weit die Mitte über dem Boden liegt. */
const MASS: Partial<Record<Deko['art'], [number, number]>> = { ballon: [54, 48], brunnen: [24, 10], bank: [24, 6], beet: [24, 3], denkmal: [22, 13], fahrraeder: [20, 6], wagen: [26, 13], markt: [27, 13], cafe: [23, 17], spielplatz: [50, 8], sportplatz: [54, 6], teich: [48, 3], windrad: [48, 40], riesenrad: [42, 30], buehne: [46, 14] };
function DekoBild({ d }: { d: Deko }) {
  const [bild, box] = useMemo((): [Flaeche[], [number, number, number, number]] => {
    if (d.art === 'platz') return [[{ d: 'M24 6L42 15Q46 18 42 21L28 29Q24 31 20 29L6 21Q2 18 6 15L20 7Q24 5 24 6Z', f: misch(FARBE[d.farbe], '#ffffff', 0.35) }], [0, -6, 48, 48]];
    const g = gebaeude(d.haus), k = VIERTEL.findIndex((v) => v.id === d.viertel);
    if (g) { const o = ortVon(k, g, 1), r = 32; return [[...zeichneGebaeude(k, g, 1), ...zeichneDach(k, g, 1, d.art, d.farbe)], [o.x - r, o.y - o.hoehe - r * 1.25, 2 * r, 2 * r]]; }
    // Dieselbe Zeichnung wie in der Stadt, auf die Mitte des Viertels gerückt.
    const [x, y] = welt(mitte(0), 0, 0), [r, hoch] = MASS[d.art] ?? [22, 16];
    return [zeichneDeko(0, { ...d, ort: [0, 0] }), [x - r, y - hoch - r, 2 * r, 2 * r]];
  }, [d]);
  const rad = DREHT[d.art], g = 58;
  return (
    <View style={{ width: g, height: g, borderRadius: 18, overflow: 'hidden' }}>
      <Zeichnung flaechen={bild} box={box} />
      {rad && <View style={{ position: 'absolute', left: ((mitte(0)[0] - rad.r - box[0]) / box[2]) * g, top: ((mitte(0)[1] - rad.hoch - rad.r - box[1]) / box[3]) * g, width: ((2 * rad.r) / box[2]) * g, height: ((2 * rad.r) / box[3]) * g }}><Zeichnung flaechen={zeichneRad(d.art, d.farbe)} box={[-rad.r, -rad.r, 2 * rad.r, 2 * rad.r]} /></View>}
    </View>
  );
}
