import erzeugeQr from 'qrcode-generator';
import { useMemo } from 'react';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useThema } from '@/ui/Thema';
import { F } from './theme';

export function Qr({ text, groesse = 200, label }: { text: string; groesse?: number; label: string }) {
  useThema();
  const [n, d] = useMemo(() => {
    const q = erzeugeQr(0, 'M'); q.addData(text); q.make();
    let p = ''; const z = q.getModuleCount();
    for (let y = 0; y < z; y++) for (let x = 0; x < z; x++) if (q.isDark(y, x)) p += `M${x} ${y}h1v1h-1z`;
    return [z, p];
  }, [text]);
  return <View accessible accessibilityRole="image" accessibilityLabel={label} style={{ backgroundColor: F.rein, padding: 16, borderRadius: 16, alignSelf: 'center' }}><Svg width={groesse} height={groesse} viewBox={`0 0 ${n} ${n}`}><Path d={d} fill={F.schwarz} /></Svg></View>;
}
