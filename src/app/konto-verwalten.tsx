import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, Text, View } from 'react-native';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion, useLaden } from '@/konto/laden';
import { Fehler, Haken, Klein, Person } from '@/konto/Teile';
import { Knopf } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const Teil = ({ titel, children }: { titel: string; children: React.ReactNode }) => { useThema(); return <View style={{ gap: 10, marginBottom: 30 }}><Text accessibilityRole="header" style={T.titel}>{titel}</Text>{children}</View>; };
export default function KontoVerwalten() {
  useThema();
  const { abmelden, loeschen } = useKonto(), a = useAktion(), bahn = useLaden(server.bahnhof), [kopiert, setKopiert] = useState(false), [weg, setWeg] = useState(false), [behalten, setBehalten] = useState(true);
  const raus = () => { router.dismissTo('/'); router.replace('/stadt'); };
  const exportieren = () => a.los(async () => {
    const text = JSON.stringify(await server.daten(), null, 2);
    if (Platform.OS === 'web') { const l = document.createElement('a'); l.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); l.download = 'groschen-daten.json'; l.click(); return; }
    await Clipboard.setStringAsync(text); setKopiert(true);
    await Share.share({ title: 'Meine Groschen-Daten', message: text }).catch(() => {});
  });
  const blockiert = bahn.daten?.blockiert ?? [];
  return (
    <Seite titel="Dein Konto">
      <Teil titel="Deine Daten"><Text style={T.neben}>Alles, was wir zu deinem Konto gespeichert haben, in einer Datei.</Text><Knopf art="leise" text="Daten exportieren" disabled={a.laeuft} onPress={exportieren} />{kopiert && <Text style={T.neben}>Liegt auch in deiner Zwischenablage.</Text>}</Teil>
      <Teil titel="Blockiert">{blockiert.length === 0 ? <Text style={T.neben}>{bahn.fehler ? bahn.fehler.text : bahn.laedt ? 'Moment …' : 'Du hast niemanden blockiert.'}</Text> : blockiert.map((p) => <Person key={p.id} p={p} onPress={() => {}} rechts={<Klein text="Freigeben" label={`${p.username} freigeben`} onPress={() => a.los(async () => { await server.entblocken(p.id); await bahn.neu(); })} />} />)}</Teil>
      <Teil titel="Passwort"><Text style={T.neben}>Wir schicken dir einen Code per E-Mail. Damit legst du ein neues Passwort fest.</Text><Knopf art="leise" text="Passwort zurücksetzen" onPress={() => router.push('/konto?passwort=1')} /></Teil>
      <Teil titel="Abmelden"><Text style={T.neben}>Deine Stadt bleibt in deinem Konto und wartet auf dich.</Text>
        <Knopf art="leise" text="Abmelden" disabled={a.laeuft} onPress={async () => { if (await a.los(() => abmelden())) raus(); }} />
        {a.fehler?.art === 'wartet_noch' && <Knopf art="leise" text="Trotzdem abmelden" onPress={async () => { if (await a.los(() => abmelden(true))) raus(); }} />}
      </Teil>
      <Fehler f={a.fehler} />
      <Teil titel="Konto löschen">
        {!weg ? <Knopf art="leise" text="Konto löschen" onPress={() => setWeg(true)} /> : <View style={{ gap: 14, backgroundColor: F.koralleHell, borderRadius: 16, padding: 18 }}>
          <Text style={T.text}>Wir löschen dein Profil, deine Abzeichen, Nachbarn und alles andere sofort vom Server. Das lässt sich nicht rückgängig machen.</Text>
          <Haken an={behalten} onPress={() => setBehalten(!behalten)} label="Stadt auf diesem Gerät behalten"><Text style={T.fett}>Stadt auf diesem Gerät behalten</Text></Haken>
          <Knopf text={a.laeuft ? 'Moment …' : 'Ja, Konto löschen'} disabled={a.laeuft} onPress={async () => { if (await a.los(() => loeschen(behalten))) raus(); }} />
          <Knopf art="leise" text="Lieber behalten" onPress={() => setWeg(false)} />
        </View>}
      </Teil>
    </Seite>
  );
}
