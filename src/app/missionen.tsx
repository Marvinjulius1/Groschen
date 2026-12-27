import { Text, View } from 'react-native';
import { SPIELBAR, lektion } from '@/content';
import { MARKE } from '@/config/marke';
import { LOHN_FEST, useStand } from '@/state/stand';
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
      <Text style={[T.neben, { marginBottom: 16 }]}>{da.length ? `Echte Aufgaben für dein echtes Geld. Für jede gibt es einmal ${LOHN_FEST.schritt} ${MARKE.waehrung}. Hak nur ab, was du wirklich gemacht hast.` : 'Nach jeder Lektion kommt hier eine echte Aufgabe dazu. Dafür gibt es Groschen.'}</Text>
      <View style={{ gap: 12 }}>{sortiert.map((g) => <Mission key={g.id} l={lektion(g.lektion)!} titel={lektion(g.lektion)!.titel} />)}</View>
    </Seite>
  );
}
