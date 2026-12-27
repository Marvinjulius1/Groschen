import { Text, View } from 'react-native';
import type { Lektion } from '@/content/typen';
import { MARKE } from '@/config/marke';
import { LOHN_FEST, useStand } from '@/state/stand';
import { MiniMuenze, Tipp, Zeichen } from './Bausteine';
import { useGefuehl } from '@/lib/gefuehl';
import { useThema } from '@/ui/Thema';
import { F, T } from './theme';

/** Ein kleiner freiwilliger Schritt im echten Leben. Niemand prüft ihn, deshalb gibt es nur einmal ein paar Groschen. */
export function Mission({ l, titel = 'Für dein echtes Leben' }: { l: Lektion; titel?: string }) {
  useThema();
  const { stand, tu } = useStand(), g = useGefuehl(), an = stand.missionen.includes(l.id), lohn = !an && stand.missionen.length >= stand.schritte;
  return (
    <Tipp role="checkbox" state={{ checked: an }} label={`${titel}: ${l.mission}${lohn ? ` Bringt ${LOHN_FEST.schritt} ${MARKE.waehrung}.` : ''}`} onPress={() => { tu({ t: 'mission', lektion: l.id }); if (lohn) g.groschen(); }} style={{ flexDirection: 'row', gap: 14, alignItems: 'flex-start', backgroundColor: an ? F.gruenHell : F.feld, borderRadius: 28, padding: 18 }}>
      <View style={{ width: 34, height: 34, borderRadius: 12, backgroundColor: an ? F.gruen : F.weiss, alignItems: 'center', justifyContent: 'center' }}>{an && <Zeichen name="haken" groesse={22} farbe={F.schwarz} />}</View>
      <View style={{ flex: 1, gap: 3 }}><View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}><Text style={[T.klein, { flex: 1 }]}>{titel}</Text>{lohn && <><MiniMuenze groesse={15} /><Text style={[T.fett, { fontSize: 15, lineHeight: 20 }]}>+{LOHN_FEST.schritt}</Text></>}</View><Text style={[T.text, { fontSize: 18, lineHeight: 25 }]}>{l.mission}</Text></View>
    </Tipp>
  );
}
