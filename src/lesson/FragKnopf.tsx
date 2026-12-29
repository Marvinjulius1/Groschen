import { Text, useWindowDimensions } from 'react-native';
import { MARKE } from '@/config/marke';
import { Tipp } from '@/ui/Bausteine';
import { Figur } from '@/ui/Figur';
import { useThema } from '@/ui/Thema';
import { F, schrift } from '@/ui/theme';

/** Blauer Knopf mit Groschen darin, damit klar ist, wen man fragt. */
export function FragKnopf({ onPress }: { onPress: () => void }) {
  useThema();
  const { width } = useWindowDimensions();
  return (
    <Tipp onPress={onPress} label={`Frag ${MARKE.figur}`} hitSlop={6} style={{ height: 40, borderRadius: 20, backgroundColor: F.blau, paddingLeft: 9, paddingRight: 14, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Figur groesse={26} mimik="neutral" schatten={false} outfit={[]} />
      <Text maxFontSizeMultiplier={1.15} style={[schrift(600), { fontSize: 15, color: F.rein }]}>Frag {width < 370 ? 'mich' : MARKE.figur}</Text>
    </Tipp>
  );
}
