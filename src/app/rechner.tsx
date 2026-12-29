import { useState, type ReactNode } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';
import { alsEuro } from '@/lesson/ablauf';
import { kredit, sozialabgaben, sparMonate, sparplan } from '@/tools/rechnen';
import { Tipp } from '@/ui/Bausteine';
import { Regler } from '@/ui/Regler';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { BREITE, F, passend, T } from '@/ui/theme';

const euro = (n: number) => `${alsEuro(Math.round(n)).replace(',00', '')}\u00a0€`, cent = (n: number) => `${alsEuro(n)}\u00a0€`;
const prozent = (n: number) => `${String(n).replace('.', ',')} %`;
const ARTEN = { ziel: 'Sparziel', zins: 'Zinseszins', kredit: 'Kredit', netto: 'Netto' } as const;
type Art = keyof typeof ARTEN;

export default function Rechner() {
  useThema();
  const [art, setArt] = useState<Art>('ziel');
  return (
    <Seite titel="Rechner">
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 20 }}>
        {(Object.keys(ARTEN) as Art[]).map((a) => <Tipp key={a} role="radio" state={{ checked: a === art, selected: a === art }} onPress={() => setArt(a)} style={{ minHeight: 46, borderRadius: 23, paddingHorizontal: 17, justifyContent: 'center', backgroundColor: a === art ? F.tinte : F.feld }}><Text style={[T.fett, { fontSize: 17, color: a === art ? F.weiss : F.tinte }]}>{ARTEN[a]}</Text></Tipp>)}
      </View>
      {art === 'ziel' ? <Ziel /> : art === 'zins' ? <Zins /> : art === 'kredit' ? <Kredit /> : <Netto />}
      <Text style={[T.klein, { marginTop: 22 }]}>Deine Eingaben werden nicht gespeichert. Alles ist eine Beispielrechnung und keine Beratung.</Text>
    </Seite>
  );
}
function Ergebnis({ gross, text, zeilen, grund = F.gruenHell }: { gross: string; text: string; zeilen?: [string, string][]; grund?: string }) {
  useThema();
  const { width } = useWindowDimensions(), groesse = passend(gross, Math.min(width, BREITE) - 92, 46, 22);
  return (
    <View accessibilityLiveRegion="polite" style={{ backgroundColor: grund, borderRadius: 16, padding: 22, gap: 4 }}>
      <Text numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.2} style={[T.gross, { fontSize: groesse, lineHeight: 54 }]}>{gross}</Text>
      <Text style={T.fett}>{text}</Text>
      {zeilen && <View style={{ marginTop: 10, gap: 5 }}>{zeilen.map(([n, w]) => <View key={n} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 10 }}><Text style={[T.neben, { flexShrink: 1, color: F.tinte }]}>{n}</Text><Text style={[T.fett, { fontSize: 17 }]}>{w}</Text></View>)}</View>}
    </View>
  );
}
const Block = ({ children }: { children: ReactNode }) => <View style={{ gap: 18 }}>{children}</View>;

function Ziel() {
  const [ziel, setZiel] = useState(1200), [da, setDa] = useState(100), [rate, setRate] = useState(60);
  const n = sparMonate(ziel, da, rate), jahre = Math.floor(n / 12), rest = n % 12;
  const dauer = [jahre && `${jahre} ${jahre === 1 ? 'Jahr' : 'Jahre'}`, rest && `${rest} ${rest === 1 ? 'Monat' : 'Monate'}`].filter(Boolean).join(', ');
  return <Block>
    <Ergebnis gross={n ? dauer : 'Geschafft'} text={n ? 'bis zu deinem Ziel, ohne Zinsen gerechnet' : 'Das Geld ist schon da.'} />
    <Regler name="Ziel" wert={ziel} von={100} bis={6000} schritt={50} zeige={euro} onWert={setZiel} />
    <Regler name="Schon gespart" wert={da} von={0} bis={3000} schritt={25} zeige={euro} onWert={setDa} />
    <Regler name="Pro Monat" wert={rate} von={5} bis={400} schritt={5} zeige={euro} onWert={setRate} />
  </Block>;
}
function Zins() {
  useThema();
  const [rate, setRate] = useState(50), [zins, setZins] = useState(4), [jahre, setJahre] = useState(20);
  const e = sparplan(rate, zins, jahre);
  return <Block>
    <Ergebnis gross={euro(e.ende)} text={`nach ${jahre} Jahren, wenn der Zinssatz immer gleich bliebe`} zeilen={[['Selbst eingezahlt', euro(e.eingezahlt)], ['Durch Zinsen dazu', euro(e.zinsen)]]} />
    <Regler name="Pro Monat" wert={rate} von={5} bis={400} schritt={5} zeige={euro} onWert={setRate} />
    <Regler name="Angenommener Zinssatz" wert={zins} von={0} bis={8} schritt={0.5} zeige={prozent} onWert={setZins} />
    <Regler name="Jahre" wert={jahre} von={1} bis={50} schritt={1} zeige={String} onWert={setJahre} />
    <Text style={T.klein}>In Wirklichkeit schwanken Erträge, und Kosten, Steuern und Inflation kommen dazu.</Text>
  </Block>;
}
function Kredit() {
  useThema();
  const [betrag, setBetrag] = useState(3000), [zins, setZins] = useState(7), [monate, setMonate] = useState(36);
  const e = kredit(betrag, zins, monate);
  return <Block>
    <Ergebnis grund={F.koralleHell} gross={cent(e.rate)} text="Rate pro Monat" zeilen={[['Insgesamt zurück', cent(e.gesamt)], ['Davon Zinsen', cent(e.zinsen)]]} />
    <Regler name="Kreditbetrag" wert={betrag} von={500} bis={20000} schritt={250} zeige={euro} onWert={setBetrag} />
    <Regler name="Effektiver Jahreszins" wert={zins} von={0} bis={18} schritt={0.5} zeige={prozent} onWert={setZins} />
    <Regler name="Laufzeit in Monaten" wert={monate} von={6} bis={96} schritt={6} zeige={String} onWert={setMonate} />
    <Text style={T.klein}>Zieh die Laufzeit nach rechts: Die Rate sinkt, die Zinsen steigen.</Text>
  </Block>;
}
function Netto() {
  useThema();
  const [brutto, setBrutto] = useState(1200), [ab23, setAb23] = useState(false);
  const e = sozialabgaben(brutto, ab23);
  return <Block>
    <Ergebnis gross={cent(e.rest)} text="nach Sozialabgaben, vor Lohnsteuer" zeilen={e.teile.map(([n, b]) => [n, `− ${cent(b)}`])} />
    <Regler name="Brutto im Monat" wert={brutto} von={700} bis={4500} schritt={10} zeige={euro} onWert={setBrutto} />
    <Tipp role="checkbox" state={{ checked: ab23 }} onPress={() => setAb23(!ab23)} style={{ minHeight: 56, borderRadius: 16, backgroundColor: ab23 ? F.gelb : F.feld, justifyContent: 'center', paddingHorizontal: 18, paddingVertical: 12 }}><Text style={[T.fett, { fontSize: 17, color: ab23 ? F.schwarz : F.tinte }]}>{ab23 ? 'Ja: ' : ''}23 oder älter und ohne Kind</Text></Tipp>
    <Text style={T.klein}>Sätze für 2027 mit durchschnittlichem Zusatzbeitrag. Lohnsteuer kommt je nach Gehalt dazu, bei vielen Azubis ist sie 0 €. In Sachsen ist die Pflegeversicherung anders aufgeteilt. Außerhalb einer Ausbildung gelten bis 2.000 € brutto oft niedrigere Beiträge.</Text>
  </Block>;
}
