import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { ScrollView, Share, Text, View } from 'react-native';
import { KONTEN_AN } from '@/config/konto';
import { useStand } from '@/state/stand';
import { Avatar } from '@/ui/Avatar';
import { Knopf, Reihe, Tipp } from '@/ui/Bausteine';
import { useThema } from '@/ui/Thema';
import { F, stil, T } from '@/ui/theme';
import { server } from './dienst';
import { useKonto } from './Konto';
import { useAktion, useLaden } from './laden';
import { einladungslink } from './link';
import { Suche } from './Suche';
import { besuche, Fehler, Klein, Person } from './Teile';
import { nachbarnAus } from './worte';

/** Echte Leute im Profil: suchen, Anfragen beantworten, besuchen. Die erfundenen Bewohner bleiben in der Stadt. */
export function Nachbarschaft() {
  useThema();
  const { stand } = useStand();
  return (
    <View style={{ marginTop: 12 }}>
      <Text accessibilityRole="header" style={[T.titel, { marginBottom: 12 }]}>Deine Nachbarn</Text>
      {KONTEN_AN && stand.konto ? <Leute /> : (
        <View style={st.kasten}>
          <Text style={T.text}>{KONTEN_AN ? 'Such deine Freunde und besucht euch gegenseitig in euren Städten.' : 'Hier suchst du bald deine Freunde und besuchst ihre Städte. In dieser Testversion sind Konten noch aus.'}</Text>
          {KONTEN_AN && <Knopf text="Konto anlegen oder anmelden" onPress={() => router.push('/konto')} />}
        </View>
      )}
    </View>
  );
}
function Leute() {
  useThema();
  const { ich, abgleichen } = useKonto(), { daten: d, fehler, neu } = useLaden(server.bahnhof), a = useAktion();
  useFocusEffect(useCallback(() => { neu(); }, [neu]));
  const antworte = (id: string, ja: boolean) => a.los(async () => { await server.antworten(id, ja); await neu(); abgleichen(); });
  const leute = d ? nachbarnAus(d) : [];
  return (
    <View style={{ gap: 14 }}>
      {d?.anfragen.map((p) => <View key={p.id} style={st.anfrage}>
        <Person p={p} unter="Möchte dich besuchen" />
        <View style={{ flexDirection: 'row', gap: 8 }}><Klein voll text="Annehmen" label={`${p.username} annehmen`} onPress={() => antworte(p.id, true)} /><Klein text="Ablehnen" label={`${p.username} ablehnen`} onPress={() => antworte(p.id, false)} /></View>
      </View>)}
      <Fehler f={a.fehler} />
      {leute.length > 0 && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 17, gap: 4 }}>
        {leute.map(({ p, wartet }) => <Tipp key={p.id} label={`${p.anzeige ?? p.username} besuchen${wartet ? ', Anfrage ist unterwegs' : ''}`} onPress={() => besuche(p.username)} style={st.kopf}>
          <View style={wartet && { opacity: 0.45 }}><Avatar a={p.avatar} groesse={60} /></View><Text numberOfLines={1} maxFontSizeMultiplier={1.2} style={[st.name, wartet && { color: F.grau }]}>{wartet ? 'Angefragt' : p.anzeige ?? p.username}</Text>
        </Tipp>)}
      </ScrollView>}
      {d && leute.length === 0 && <Text style={T.neben}>Noch niemand da. Such einen Namen oder lade jemanden ein.</Text>}
      {!d && <Text accessibilityLiveRegion="polite" style={T.neben}>{!fehler ? 'Wir schauen, wer da ist …' : fehler.art === 'offline' ? 'Du bist offline. Deine Nachbarn siehst du, sobald du wieder Netz hast.' : fehler.text}</Text>}
      {!d && fehler && <View style={{ alignSelf: 'flex-start' }}><Klein text="Noch mal versuchen" onPress={neu} /></View>}
      <Suche onNeu={neu} />
      <View>
        {ich && <Reihe zeichen="plus" titel="Jemanden einladen" onPress={() => { Share.share({ message: `Besuch meine Stadt in Groschen: ${einladungslink(ich.username)}` }).catch(() => router.push('/bahnhof')); }} />}
        <Reihe zeichen="leute" titel="Alle Nachbarn und Neuigkeiten" onPress={() => router.push('/bahnhof')} />
      </View>
    </View>
  );
}
const st = stil((F) => ({
  kasten: { backgroundColor: F.feld, borderRadius: 16, padding: 20, gap: 16 },
  anfrage: { backgroundColor: F.feld, borderRadius: 16, paddingHorizontal: 16, paddingTop: 6, paddingBottom: 14 },
  kopf: { width: 74, alignItems: 'center', gap: 6 },
  name: { ...T.fett, fontSize: 14, lineHeight: 18, maxWidth: 72 },
}));
