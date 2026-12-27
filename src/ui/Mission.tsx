import { Text, View } from 'react-native';
import type { Lektion } from '@/content/typen';
import { useStand } from '@/state/stand';
import { Tipp, Zeichen } from './Bausteine';
import { useThema } from '@/ui/Thema';
import { F, T } from './theme';

/** Ein kleiner freiwilliger Schritt im echten Leben. Ohne Belohnung in Groschen, weil niemand ihn prüfen kann. */
export function Mission({ l, titel = 'Für dein echtes Leben' }: { l: Lektion; titel?: string }) {
  useThema();
  const { stand, tu } = useStand(), an = stand.missionen.includes(l.id);
  return (
    <Tipp role="checkbox" state={{ checked: an }} label={`${titel}: ${l.mission}`} onPress={() => tu({ t: 'mission', lektion: l.id })} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: an ? F.gruenHell : F.blauHell, borderRadius: 28, padding: 18 }}>
      <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: an ? F.gruen : F.weiss, alignItems: 'center', justifyContent: 'center' }}>{an && <Zeichen name="haken" groesse={22} farbe={F.schwarz} />}</View>
      <View style={{ flex: 1, gap: 3 }}><Text style={T.klein}>{titel}</Text><Text style={[T.text, { fontSize: 18, lineHeight: 25 }]}>{l.mission}</Text></View>
    </Tipp>
  );
}
