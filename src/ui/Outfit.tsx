import type { ReactNode } from 'react';
import { View } from 'react-native';
import Svg, { Circle, G, Path, Rect } from 'react-native-svg';
import { misch } from '@/city/stift';
import { FARBE } from './theme';

const S = '#111318', W = '#ffffff', B = FARBE.blau, K = FARBE.koralle, G1 = FARBE.gruen, Y = FARBE.gelb, R = FARBE.rosa;
const blume = (x: number, y: number, c: string, r = 6) => <G key={x}>{[0, 72, 144, 216, 288].map((w) => { const a = (w * Math.PI) / 180; return <Circle key={w} cx={x + Math.cos(a) * r} cy={y + Math.sin(a) * r} r={r * 0.78} fill={c} />; })}<Circle cx={x} cy={y} r={r * 0.6} fill={c === Y ? W : Y} /></G>;
/** Jedes Outfit im Maß der Figur: Die Münze liegt um 57/59 mit Radius 48, die Augen bei 47/56 und 72/56. */
const ZEICHNUNG: Record<string, () => ReactNode> = {
  'outfit-partyhut': () => <><Path d="M33 20L62 -44L86 17Q59 5 33 20Z" fill={K} /><Path d="M45 -6L74 -14M38 9L81 1" stroke={Y} strokeWidth={6} /><Circle cx={62} cy={-45} r={9} fill={B} /></>,
  'outfit-muetze': () => <><Circle cx={57} cy={-22} r={11} fill={K} /><Path d="M15 30Q14 -17 57 -17Q100 -17 99 30Z" fill={B} /><Path d="M36 -10Q30 6 31 26M57 -14V26M78 -10Q84 6 83 26" stroke={misch(B, S, 0.25)} strokeWidth={4} fill="none" /><Path d="M16 29Q57 17 98 29" stroke={misch(B, W, 0.72)} strokeWidth={15} strokeLinecap="round" fill="none" /></>,
  'outfit-kappe': () => <><Path d="M15 29Q17 -12 57 -12Q95 -12 99 27Q57 14 15 29Z" fill={G1} /><Path d="M58 20Q98 8 134 27Q136 36 124 36Q92 24 58 30Z" fill={misch(G1, S, 0.3)} /><Circle cx={57} cy={-12} r={5} fill={misch(G1, S, 0.3)} /><Path d="M36 4a9 9 0 1 0 18 0a9 9 0 1 0 -18 0Z" fill={Y} /></>,
  'outfit-brille': () => <><Path d="M28 56a17 17 0 1 0 34 0a17 17 0 1 0 -34 0M66 56a17 17 0 1 0 34 0a17 17 0 1 0 -34 0" fill={W} fillOpacity={0.45} stroke={S} strokeWidth={5.5} /><Path d="M61 53Q64 49 67 53M28 52L10 47" stroke={S} strokeWidth={5.5} strokeLinecap="round" fill="none" /></>,
  'outfit-kochmuetze': () => <><Path d="M26 14Q2 4 14 -16Q24 -32 40 -24Q48 -42 66 -34Q84 -40 90 -22Q110 -14 98 4Q94 12 88 14Z" fill={W} stroke="#c6d2da" strokeWidth={2.5} /><Path d="M25 10H90L88 28Q57 17 27 28Z" fill={W} stroke="#c6d2da" strokeWidth={2.5} /><Path d="M44 -8V4M58 -12V4M72 -8V4" stroke="#c6d2da" strokeWidth={3} strokeLinecap="round" /></>,
  'outfit-bauhelm': () => <><Path d="M16 26Q16 -18 57 -18Q98 -18 98 24Z" fill="#FF7A2F" /><Path d="M49 -20H65V20H49Z" fill="#E25F16" /><Path d="M8 28Q57 14 108 27" stroke="#FF7A2F" strokeWidth={11} strokeLinecap="round" fill="none" /><Path d="M27 8Q30 -4 40 -9" stroke={W} strokeWidth={5} strokeLinecap="round" fill="none" opacity={0.7} /></>,
  'outfit-sonnenbrille': () => <><Path d="M27 45H62V56Q62 71 45 71Q27 71 27 56ZM66 45H101V56Q101 71 84 71Q66 71 66 56Z" fill={S} stroke={S} strokeWidth={4} strokeLinejoin="round" /><Path d="M12 45H102" stroke={S} strokeWidth={7} strokeLinecap="round" /><Path d="M34 61L43 50M73 61L82 50" stroke={W} strokeWidth={4.5} strokeLinecap="round" opacity={0.75} /></>,
  'outfit-kopfhoerer': () => <><Path d="M9 56Q7 0 57 0Q107 0 105 56" stroke={S} strokeWidth={9} fill="none" /><Rect x={-4} y={40} width={20} height={36} rx={10} fill={B} /><Rect x={98} y={40} width={20} height={36} rx={10} fill={B} /></>,
  'outfit-blumenkranz': () => <><Path d="M13 35Q30 10 57 10Q84 10 101 35" stroke={G1} strokeWidth={8} strokeLinecap="round" fill="none" />{blume(14, 33, K)}{blume(33, 17, W, 7)}{blume(57, 9, R, 8)}{blume(81, 16, B, 7)}{blume(100, 33, W)}</>,
  'outfit-maske': () => <><Path d="M14 44L-12 34L-6 50L-16 60L14 58Z" fill={misch(K, S, 0.25)} /><Path fillRule="evenodd" d="M12 42Q36 34 59 45Q82 34 103 42Q106 68 82 72Q66 72 59 62Q50 72 34 72Q10 68 12 42ZM35 56a12 14 0 1 0 24 0a12 14 0 1 0 -24 0M60.5 56a12 14 0 1 0 24 0a12 14 0 1 0 -24 0" fill={K} /></>,
  'outfit-doktorhut': () => <><Path d="M29 4H86V25Q57 12 29 26Z" fill="#26304a" /><Path d="M57 -28L118 -6L57 14L-4 -6Z" fill={S} /><Path d="M57 -7L100 -2V20" stroke={Y} strokeWidth={4} fill="none" strokeLinecap="round" /><Path d="M95 18H105L107 32H93Z" fill={Y} /></>,
  'outfit-astronaut': () => <><Path d="M100 4L114 -20" stroke="#8a96a0" strokeWidth={5} /><Circle cx={115} cy={-22} r={7} fill={K} /><Circle cx={57} cy={59} r={60} fill="#BFE4FF" fillOpacity={0.22} stroke="#dfe8ee" strokeWidth={9} /><Circle cx={57} cy={59} r={65} fill="none" stroke="#aebcc7" strokeWidth={2.5} /><Path d="M16 42Q23 22 42 14" stroke={W} strokeWidth={7} strokeLinecap="round" fill="none" /><Rect x={-12} y={48} width={12} height={26} rx={5} fill={B} /><Rect x={114} y={48} width={12} height={26} rx={5} fill={B} /></>,
};
export const hatOutfit = (id?: string | null) => !!id && id in ZEICHNUNG;
/** Liegt über der Figur und ragt über ihren Rand hinaus. g: Größe der Figur. */
export function Outfit({ id, g }: { id: string; g: number }) {
  const zeichne = ZEICHNUNG[id], e = g / 120;
  if (!zeichne) return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: -24 * e, top: -60 * e, width: 168 * e, height: 190 * e }}><Svg width="100%" height="100%" viewBox="-24 -60 168 190" aria-hidden><G transform="rotate(-7 60 60)">{zeichne()}</G></Svg></View>;
}
