import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useMemo } from 'react';
import { Zeichnung } from '@/city/Bild';
import { DREHT, misch, welt, mitte, ortVon, zeichneDach, zeichneDeko, zeichneGebaeude, zeichneRad, type Flaeche } from '@/city/zeichnen';
import { MARKE, PRO_OFFEN } from '@/config/marke';
import { SeltenBild } from '@/city/Selten';
import { DEKO, gebaeude, OUTFITS, SELTENES, VIERTEL } from '@/content';
import type { Deko, Selten } from '@/content/typen';
import { useGefuehl } from '@/lib/gefuehl';
import { tausend } from '@/lib/zahl';
import { dekoOffen, viertelBegonnen } from '@/state/regeln';
import { useStand } from '@/state/stand';
import { Knopf, MiniMuenze, Tipp, Zeichen } from '@/ui/Bausteine';
import { Figur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, FARBE, T } from '@/ui/theme';

export default function Shop() {
  useThema();
  const { stand } = useStand();
  // Deko gibt es für Viertel, in denen schon ein Gebäude steht. Was jemand schon gekauft hat, bleibt immer zu sehen.
  const zeigt = VIERTEL.map((v) => ({ v, liste: DEKO.filter((d) => d.viertel === v.id && (dekoOffen(stand.stufen, d) || stand.deko.includes(d.id))) })).filter((x) => x.liste.length);
  const naechstes = VIERTEL.find((v) => !viertelBegonnen(stand.stufen, v.id));
  return (
    <Seite reiter titel="Shop" rechts={<View accessible accessibilityLabel={`${stand.groschen} ${MARKE.waehrung}`} style={{ minHeight: 44, borderRadius: 22, paddingHorizontal: 15, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: F.feld }}><MiniMuenze /><Text style={T.fett}>{tausend(stand.groschen)}</Text></View>}>
      <Text style={[T.neben, { marginBottom: 16 }]}>{MARKE.waehrung} verdienst du nur mit Lernen. Sie haben keinen echten Geldwert.</Text>
      <Tipp onPress={() => router.push('/outfits')} label={`Outfits für ${MARKE.figur}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.feld, borderRadius: 28, padding: 16, marginBottom: 12 }}>
        <View style={{ height: 66, justifyContent: 'flex-end' }}><Figur groesse={50} outfit={stand.outfit ?? OUTFITS[6].id} mimik="froh" schatten={false} /></View><View style={{ flex: 1 }}><Text style={T.fett}>Outfits für {MARKE.figur}</Text><Text style={T.klein}>Von Partyhut bis Raumhelm</Text></View><Zeichen name="weiter" groesse={20} />
      </Tipp>
      {naechstes && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.gelbHell, borderRadius: 28, padding: 18 }}>
        <Figur groesse={58} mimik="frech" schatten={false} />
        <View style={{ flex: 1, gap: 3 }}><Text style={T.fett}>{zeigt.length ? `Als Nächstes: ${naechstes.name}` : 'Erst bauen, dann schmücken.'}</Text><Text style={T.neben}>{`Steht dort dein erstes Gebäude, gibt es Deko für ${naechstes.name}.`}</Text></View>
      </View>}
      {!zeigt.length && <Knopf text="Zur Stadt" onPress={() => router.navigate('/stadt')} style={{ marginTop: 16 }} />}
      {zeigt.map(({ v, liste }) => (
        <View key={v.id} style={{ marginTop: 22 }}>
          <Text accessibilityRole="header" style={[T.titel, { marginBottom: 6 }]}>{v.name}</Text>
          {liste.map((d) => <Zeile key={d.id} d={d} />)}
        </View>
      ))}
      {!!zeigt.length && <View style={{ marginTop: 26 }}>
        <Text accessibilityRole="header" style={T.titel}>Selten</Text>
        <Text style={[T.neben, { marginBottom: 8 }]}>Für den Himmel über deiner Stadt. Darauf spart man eine Weile.</Text>
        {SELTENES.map((x) => <SeltenZeile key={x.id} x={x} />)}
      </View>}
    </Seite>
  );
}
function SeltenZeile({ x }: { x: Selten }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), da = stand.deko.includes(x.id), geht = stand.groschen >= x.preis;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: 1, borderColor: F.linie }}>
      <SeltenBild id={x.id} />
      <View style={{ flex: 1 }}><Text style={T.fett}>{x.name}</Text><Text style={T.klein}>{x.text}</Text>
        {!da && !geht && <View accessible accessibilityLabel={`${stand.groschen} von ${x.preis} ${MARKE.waehrung} gespart`} style={{ height: 6, borderRadius: 3, backgroundColor: F.linie, marginTop: 8, overflow: 'hidden' }}><View style={{ height: 6, borderRadius: 3, width: `${Math.min(100, (stand.groschen / x.preis) * 100)}%`, backgroundColor: F.gruen }} /></View>}
      </View>
      {da ? <Tipp onPress={() => router.navigate('/stadt')} label={`${x.name} am Himmel ansehen`} style={[knopf, { backgroundColor: F.gruenHell }]}><Text style={[T.fett, { fontSize: 16 }]}>Ansehen</Text></Tipp>
        : <Tipp disabled={!geht} onPress={() => { tu({ t: 'deko', id: x.id }); g.groschen(); }} label={`${x.name} für ${x.preis} ${MARKE.waehrung} kaufen`} style={[knopf, { backgroundColor: geht ? F.tinte : F.feld }]}><MiniMuenze groesse={17} /><Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{tausend(x.preis)}</Text></Tipp>}
    </View>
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
      <View style={{ flex: 1 }}><Text style={T.fett}>{d.name}</Text><Text style={T.klein}>{da ? 'Steht in deiner Stadt' : zu ? `Später in ${MARKE.pro}` : fehlt > 0 ? `Dir fehlen noch ${tausend(fehlt)}` : d.pro ? `${MARKE.pro}, zum Testen offen` : haus ? `Für das Dach: ${haus.name}` : 'Kannst du aufstellen'}</Text></View>
      {da ? <Tipp onPress={() => router.navigate({ pathname: '/stadt', params: { viertel: d.viertel, haus: d.haus } })} label={`${d.name} in der Stadt ansehen`} style={[knopf, { backgroundColor: F.gruenHell }]}><Text style={[T.fett, { fontSize: 16 }]}>Ansehen</Text></Tipp>
        : !zu && <Tipp disabled={!geht} onPress={() => { tu({ t: 'deko', id: d.id }); g.groschen(); }} label={`${d.name} für ${d.preis} ${MARKE.waehrung} aufstellen`} style={[knopf, { backgroundColor: geht ? F.tinte : F.feld }]}><MiniMuenze groesse={17} /><Text style={[T.fett, { color: geht ? F.weiss : F.grau }]}>{tausend(d.preis)}</Text></Tipp>}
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
