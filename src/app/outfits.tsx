import { useState } from 'react';
import { ScrollView, Text, View } from 'react-native';
import { MARKE } from '@/config/marke';
import { OUTFITS } from '@/content';
import { useGefuehl } from '@/lib/gefuehl';
import { tausend } from '@/lib/zahl';
import { useStand } from '@/state/stand';
import { Knopf, MiniMuenze, Tipp, Zeichen } from '@/ui/Bausteine';
import { BewegteFigur, Figur } from '@/ui/Figur';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, stil, T } from '@/ui/theme';

/** Der Kleiderschrank von Groschen: anprobieren kostet nichts, gekauft wird nur mit Groschen aus dem Lernen. */
export default function Outfits() {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), [probe, setProbe] = useState<string | null>(stand.outfit), [mal, setMal] = useState(0);
  const o = OUTFITS.find((x) => x.id === probe), da = !o || stand.deko.includes(o.id), traegt = stand.outfit === probe, fehlt = o && !da ? o.preis - stand.groschen : 0;
  const nimm = () => { if (o && !da) { tu({ t: 'deko', id: o.id }); g.groschen(); } else g.tipp(); tu({ t: 'outfit', id: probe }); setMal(mal + 1); };
  return (
    <Seite titel="Outfits" unten={
      <Knopf disabled={traegt || fehlt > 0} onPress={nimm} text={traegt ? (o ? 'Trägt er gerade' : 'Ganz er selbst') : fehlt > 0 ? `Dir fehlen noch ${tausend(fehlt)}` : o && !da ? `Kaufen und anziehen, ${tausend(o.preis)}` : o ? 'Anziehen' : 'Alles ausziehen'} />
    }>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><MiniMuenze groesse={24} /><Text style={T.titel}>{tausend(stand.groschen)}</Text></View>
      <View style={{ height: 276, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 14 }}><BewegteFigur key={mal} auftritt={mal ? 'faellt' : 'da'} hoehe={200} groesse={164} mimik="froh" funken={mal > 0} outfit={probe} /></View>
      <Text accessibilityLiveRegion="polite" style={[T.titel, { textAlign: 'center' }]}>{o?.name ?? 'Ohne alles'}</Text>
      <Text style={[T.neben, { textAlign: 'center', marginBottom: 14 }]}>{!o ? 'Schick ist er sowieso.' : da ? 'Gehört dir.' : 'Anprobieren ist umsonst.'}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 22, gap: 10 }} accessibilityRole="radiogroup">
        {[null, ...OUTFITS].map((x) => {
          const id = x?.id ?? null, meins = !x || stand.deko.includes(x.id);
          return (
            <Tipp key={id ?? 'ohne'} role="radio" state={{ checked: probe === id }} label={x ? `${x.name}, ${meins ? 'gehört dir' : `${x.preis} ${MARKE.waehrung}`}` : 'Ohne Outfit'} onPress={() => { g.tipp(); setProbe(id); }} style={{ width: 92, alignItems: 'center', gap: 6 }}>
              <View style={[st.kreis, { borderColor: probe === id ? F.tinte : 'transparent' }]}><Figur groesse={44} outfit={id} schatten={false} /></View>
              {!x ? <Text style={T.klein}>Ohne</Text> : meins ? <Zeichen name="haken" groesse={20} farbe={F.gruenText} /> : <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><MiniMuenze groesse={14} /><Text maxFontSizeMultiplier={1.3} style={[T.fett, { fontSize: 16, lineHeight: 20 }]}>{tausend(x.preis)}</Text></View>}
            </Tipp>
          );
        })}
      </ScrollView>
      <Text style={[T.klein, { textAlign: 'center', marginTop: 18 }]}>{MARKE.waehrung} verdienst du nur mit Lernen. Sie haben keinen echten Geldwert.</Text>
    </Seite>
  );
}
const st = stil((F) => ({ kreis: { width: 92, height: 92, borderRadius: 46, borderWidth: 3, backgroundColor: F.feld, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 13 } }));
