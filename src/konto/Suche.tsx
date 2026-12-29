import { useState } from 'react';
import { Text, View } from 'react-native';
import { Tipp, Zeichen } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';
import { server } from './dienst';
import { useAktion } from './laden';
import { Fehler, Feld, Klein, Person } from './Teile';
import type { Profil } from './typen';

/** Sucht nach dem genauen Nutzernamen. Ähnliche Namen zeigen wir nicht, damit niemand Profile durchstöbern kann. */
export function Suche({ onNeu }: { onNeu?: () => void }) {
  useThema();
  const [name, setName] = useState(''), [fund, setFund] = useState<Profil | null>(), a = useAktion(), n = name.trim().replace(/^@/, '').toLowerCase(), kurz = n.length < 3;
  const los = () => a.los(async () => { setFund(undefined); setFund(await server.profil(n)); });
  const dazu = (p: Profil) => a.los(async () => { const beziehung = await server.folgen(p.id); setFund({ ...p, beziehung }); onNeu?.(); });
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1 }}><Feld titel="Nutzername suchen" value={name} onChangeText={(x) => { setName(x); setFund(undefined); }} autoCapitalize="none" autoCorrect={false} autoComplete="off" maxLength={21} placeholder="Genauer Name" onSubmitEditing={() => !kurz && los()} returnKeyType="search" /></View>
        <Tipp label="Suchen" disabled={a.laeuft || kurz} onPress={los} style={{ width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: kurz ? F.feld : F.tinte }}><Zeichen name="suche" farbe={kurz ? F.grau : F.weiss} /></Tipp>
      </View>
      {fund === null && <Text accessibilityLiveRegion="polite" style={T.neben}>Unter diesem Namen haben wir niemanden gefunden. Stimmt jeder Buchstabe?</Text>}
      {fund && <View accessibilityLiveRegion="polite" style={{ backgroundColor: F.feld, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 }}>
        <Person p={fund} unter={fund.ich ? 'Das bist du.' : fund.beziehung === 'angefragt' ? 'Anfrage ist unterwegs' : fund.beziehung === 'bestaetigt' ? 'Ist in deiner Nachbarschaft' : fund.privat ? 'Privat' : `@${fund.username}`}
          rechts={!fund.ich && fund.beziehung === 'keine' ? <Klein voll text={a.laeuft ? 'Moment …' : 'Hinzufügen'} label={`${fund.username} als Nachbar hinzufügen`} onPress={() => !a.laeuft && dazu(fund)} /> : undefined} />
      </View>}
      <Fehler f={a.fehler} />
    </View>
  );
}
