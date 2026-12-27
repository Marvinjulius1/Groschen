import { Text, View } from 'react-native';
import { SPIELBAR, lektion } from '@/content';
import { useStand } from '@/state/stand';
import { Mission } from '@/ui/Mission';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

export default function Missionen() {
  useThema();
  const { stand } = useStand();
  const da = SPIELBAR.filter((g) => stand.stufen[g.id] > 0 && lektion(g.lektion)?.mission);
  const sortiert = [...da].sort((a, b) => Number(stand.missionen.includes(a.lektion!)) - Number(stand.missionen.includes(b.lektion!)));
  return (
    <Seite titel="Im echten Leben">
      <Text style={[T.neben, { marginBottom: 16 }]}>{da.length ? 'Such dir aus, was zu dir passt. Niemand prüft das nach, und nichts davon ist Pflicht.' : 'Nach jeder Lektion kommt hier ein kleiner Schritt dazu, den du wirklich machen kannst.'}</Text>
      <View style={{ gap: 12 }}>{sortiert.map((g) => <Mission key={g.id} l={lektion(g.lektion)!} titel={lektion(g.lektion)!.titel} />)}</View>
    </Seite>
  );
}
