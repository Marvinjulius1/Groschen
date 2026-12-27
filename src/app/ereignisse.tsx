import { router } from 'expo-router';
import { Text } from 'react-native';
import { EREIGNISSE } from '@/content';
import { useStand } from '@/state/stand';
import { Zeile } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

export default function Ereignisse() {
  useThema();
  const { stand } = useStand();
  return (
    <Seite titel="Stadtereignisse">
      <Text style={[T.neben, { marginBottom: 10 }]}>Was passiert, wenn? Groschen läuft mit dir durch die Stadt und zeigt es an den Gebäuden. Alles sind Beispiele, deiner Stadt passiert nichts.</Text>
      {EREIGNISSE.map((e) => <Zeile key={e.id} titel={e.titel} text={e.id in stand.ereignisse ? 'Schon angesehen' : undefined} onPress={() => router.dismissTo({ pathname: '/stadt', params: { ereignis: e.id } })} />)}
    </Seite>
  );
}
