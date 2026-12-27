import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { useRuhig } from '@/lib/gefuehl';
import { useThema } from './Thema';
import { F, FARBE } from './theme';

/** Ab so vielen Lerntagen bekommt die Flamme etwas dazu. */
export const WACHSTUM = [3, 7, 14, 30];
/** Eine kleine Flamme mit den Augen von Groschen. reihe 0: Sie ist aus und schläft. */
export function Flamme({ reihe, groesse = 96, gesicht = true }: { reihe: number; groesse?: number; gesicht?: boolean }) {
  useThema();
  const ruhig = useRuhig(), an = reihe > 0, w = useSharedValue(0), stufe = WACHSTUM.filter((n) => reihe >= n).length;
  useEffect(() => {
    if (ruhig || !an) return;
    const t = (z: number, ms: number) => withTiming(z, { duration: ms, easing: Easing.inOut(Easing.sin) });
    w.set(withRepeat(withSequence(t(1, 620), t(-0.6, 540), t(0.5, 480), t(0, 560)), -1));
    return () => { cancelAnimation(w); w.set(0); };
  }, [w, ruhig, an]);
  const lodert = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + w.get() * 0.035 }, { skewX: `${w.get() * 2.2}deg` }] }));
  const aussen = an ? FARBE.koralle : F.linie, mitte = an ? '#FF9A3D' : F.feld, innen = an ? FARBE.gelb : F.weiss, kern = stufe >= 3 && an ? '#FFF3C9' : innen;
  return (
    <View style={{ width: groesse, height: groesse }} aria-hidden>
      <Animated.View style={[{ width: groesse, height: groesse, transformOrigin: '50% 92%' }, lodert]}>
        <Svg width={groesse} height={groesse} viewBox="0 0 100 100">
          {stufe >= 1 && <Path d="M22 80Q4 66 12 44Q18 52 24 52Q22 38 30 30Q44 60 30 84ZM78 80Q96 66 88 44Q82 52 76 52Q78 38 70 30Q56 60 70 84Z" fill="#E0402F" />}
          <Path d="M50 94C27 94 17 78 19 61C20 50 27 46 29 34C36 38 38 43 38 49C46 40 48 24 43 7C62 14 70 30 68 45C71 44 73 41 74 37C82 47 83 56 81 66C79 83 69 94 50 94Z" fill={aussen} />
          <Path d="M50 94C33 94 27 82 29 69C31 60 37 58 39 50C44 53 45 57 45 61C51 54 53 46 51 36C62 43 66 52 64 61C67 60 68 58 69 56C72 63 72 68 71 74C69 86 62 94 50 94Z" fill={mitte} />
          <Path d="M50 94C38 94 34 86 35 77C36 69 44 67 47 56C58 62 65 69 65 78C65 87 60 94 50 94Z" fill={kern} />
          {stufe >= 2 && [[14, 26, 3.4, FARBE.gelb], [87, 22, 4, FARBE.koralle], [74, 10, 2.8, FARBE.gelb]].map(([x, y, r, c]) => <Circle key={String(x)} cx={x as number} cy={y as number} r={r as number} fill={c as string} />)}
          {stufe >= 4 && [[6, 40, 3.2, FARBE.gruen], [95, 40, 3, FARBE.blau], [26, 10, 3.6, FARBE.gruen]].map(([x, y, r, c]) => <Circle key={String(x)} cx={x as number} cy={y as number} r={r as number} fill={c as string} />)}
          {gesicht && (an ? <><Rect x={41} y={70} width={5} height={12} rx={2.5} fill="#111318" /><Rect x={54} y={70} width={5} height={12} rx={2.5} fill="#111318" /></>
            : <Path d="M39 77Q43 81 47 77M53 77Q57 81 61 77" stroke={F.grau} strokeWidth={3.4} strokeLinecap="round" fill="none" />)}
        </Svg>
      </Animated.View>
    </View>
  );
}
