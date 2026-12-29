import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { ERFOLGE, istFrei, NICHT_MEHR } from '@/state/erfolge';
import { useStand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

const auf = (id: string) => router.push({ pathname: '/abzeichen/[id]', params: { id } });
/** Oben die eigene Sammlung, darunter die Sonderaufgaben: erst was frei ist, dann was noch wartet. */
export default function Erfolge() {
  useThema();
  const { stand, tu } = useStand();
  useEffect(() => { tu({ t: 'erfolgeGesehen' }); }, [tu]);
  const hat = ERFOLGE.filter((e) => e.id in stand.erfolge), offen = ERFOLGE.filter((e) => !(e.id in stand.erfolge) && !NICHT_MEHR.includes(e.id)), frei = offen.filter((e) => istFrei(e, stand)), rest = offen.filter((e) => !frei.includes(e));
  return (
    <Seite titel="Abzeichen">
      {hat.length > 0 ? <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 24, marginBottom: 12 }}>
        {hat.map((e) => <View key={e.id} style={{ width: '33.33%' }}><Tipp onPress={() => auf(e.id)} label={`${e.name}. ${e.text}`} style={{ alignItems: 'center', gap: 8, paddingHorizontal: 4 }}><Abzeichen e={e} groesse={88} /><Text style={[T.klein, { color: F.tinte, textAlign: 'center' }]}>{e.name}</Text></Tipp></View>)}
      </View> : <Text style={T.neben}>Für jedes Abzeichen gibt es eine Sonderaufgabe. Die erste wartet nach deiner ersten Lektion.</Text>}
      {frei.length > 0 && <Text accessibilityRole="header" style={[T.titel, { marginTop: 26, marginBottom: 6 }]}>Jetzt möglich</Text>}
      {frei.map((e) => (
        <Tipp key={e.id} onPress={() => auf(e.id)} label={`Sonderaufgabe: ${e.name}. ${e.aufgabe}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: F.feld, borderRadius: 16, padding: 16, marginTop: 8 }}>
          <Abzeichen e={e} groesse={62} /><View style={{ flex: 1, gap: 2 }}><Text style={T.fett}>{e.name}</Text><Text style={T.klein}>{e.aufgabe}</Text></View><Zeichen name="weiter" groesse={20} />
        </Tipp>
      ))}
      {rest.length > 0 && <Text accessibilityRole="header" style={[T.titel, { marginTop: 30, marginBottom: 4 }]}>Noch zu holen</Text>}
      {rest.map((e) => {
        const [a, b] = e.stand(stand), n = Math.min(a, b);
        return (
          <Tipp key={e.id} onPress={() => auf(e.id)} label={`${e.name}. ${e.vorher || e.aufgabe} ${n} von ${b}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: F.linie }}>
            <Abzeichen e={e} groesse={62} offen />
            <View style={{ flex: 1, gap: 2 }}><Text style={T.fett}>{e.name}</Text><Text style={T.klein}>{e.vorher || e.aufgabe}</Text>
              {b > 1 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 5 }}><View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: F.linie }}><View style={{ width: `${(n / b) * 100}%`, height: 6, borderRadius: 3, backgroundColor: F.gruen }} /></View><Text style={T.klein}>{n} von {b}</Text></View>}
            </View>
          </Tipp>
        );
      })}
    </Seite>
  );
}
