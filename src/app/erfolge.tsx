import { useEffect } from 'react';
import { Text, View } from 'react-native';
import { ERFOLGE, NICHT_MEHR } from '@/state/erfolge';
import { useStand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

export default function Erfolge() {
  useThema();
  const { stand, tu } = useStand();
  useEffect(() => { tu({ t: 'erfolgeGesehen' }); }, [tu]);
  const hat = ERFOLGE.filter((e) => e.id in stand.erfolge), offen = ERFOLGE.filter((e) => !(e.id in stand.erfolge) && !NICHT_MEHR.includes(e.id));
  return (
    <Seite titel="Deine Abzeichen">
      <Text style={[T.neben, { marginBottom: 18 }]}>{hat.length ? 'Du bekommst sie für das, was du kannst. Einmal verdient, bleiben sie.' : 'Hier landet alles, was du kannst. Das erste gibt es nach deiner ersten Lektion.'}</Text>
      {hat.length > 0 && <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 22, marginBottom: 26 }}>
        {hat.map((e) => (
          <View key={e.id} style={{ width: '50%', alignItems: 'center', gap: 8, paddingHorizontal: 6 }} accessible accessibilityLabel={`${e.name}. ${e.text}`}>
            <Abzeichen e={e} groesse={118} /><Text style={[T.fett, { textAlign: 'center' }]}>{e.name}</Text><Text style={[T.klein, { textAlign: 'center' }]}>{e.text}</Text>
          </View>
        ))}
      </View>}
      {offen.length > 0 && <Text accessibilityRole="header" style={[T.titel, { marginBottom: 4 }]}>Noch zu holen</Text>}
      {offen.map((e) => {
        const [a, b] = e.stand(stand), n = Math.min(a, b);
        return (
          <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: F.linie }} accessible accessibilityLabel={`${e.name}. ${e.text} ${n} von ${b}`}>
            <Abzeichen e={e} groesse={62} offen />
            <View style={{ flex: 1, gap: 2 }}><Text style={T.fett}>{e.name}</Text><Text style={T.klein}>{e.text}</Text>
              {b > 1 && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 5 }}><View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: F.linie }}><View style={{ width: `${(n / b) * 100}%`, height: 7, borderRadius: 4, backgroundColor: F.gruen }} /></View><Text style={T.klein}>{n} von {b}</Text></View>}
            </View>
          </View>
        );
      })}
    </Seite>
  );
}
