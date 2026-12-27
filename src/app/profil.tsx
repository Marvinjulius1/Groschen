import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useKonto } from '@/konto/Konto';
import { Abzeichenwand, Viertelleiste, Zahlen } from '@/konto/ProfilTeile';
import { Zustand } from '@/konto/Teile';
import { useStand } from '@/state/stand';
import { Avatar } from '@/ui/Avatar';
import { Zeile } from '@/ui/Bausteine';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { T } from '@/ui/theme';

export default function ProfilSeite() {
  useThema();
  const { ich } = useKonto(), { stand } = useStand();
  if (!ich) return <Seite titel="Dein Profil"><Zustand mimik="denkt" titel={stand.konto ? 'Dein Profil lädt noch.' : 'Du hast noch kein Konto.'} text={stand.konto ? 'Dafür braucht es kurz Internet.' : undefined} knopf={stand.konto ? undefined : 'Konto anlegen'} onPress={() => router.push('/konto')} /></Seite>;
  return (
    <Seite titel="Dein Profil">
      <View style={{ gap: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}><Avatar a={ich.avatar} groesse={104} /><View style={{ flex: 1, gap: 2 }}><Text numberOfLines={2} style={T.titel}>{ich.anzeige}</Text><Text style={T.neben}>@{ich.username}</Text><Zahlen follower={ich.follower} gefolgt={ich.gefolgt} /></View></View>
        {ich.gesperrt && <Text style={T.neben}>Dein Konto ist für andere gerade unsichtbar, weil es gemeldet wurde. Lernen geht normal weiter.</Text>}
        <Viertelleiste stufen={stand.stufen} />
        <Abzeichenwand ids={Object.keys(stand.erfolge)} oben={ich.angeheftet} />
        <View>
          <Zeile zeichen="person" farbe="gelb" titel="Avatar, Name und Lieblinge" text="Bis zu 3 Abzeichen kannst du oben anheften" onPress={() => router.push('/profil-bauen')} />
          <Zeile zeichen="schloss" farbe="blau" titel="Wer sieht was?" text={ich.oeffentlich ? 'Dein Profil ist öffentlich' : 'Dein Profil ist privat'} onPress={() => router.push('/sichtbarkeit')} />
          <Zeile zeichen="regler" farbe="gruen" titel="Konto verwalten" text="Daten, Blockierte, Abmelden, Löschen" onPress={() => router.push('/konto-verwalten')} />
          {ich.admin && <Zeile zeichen="blatt" farbe="koralle" titel="Meldungen bearbeiten" text="Nur für das Team" onPress={() => router.push('/meldungen')} />}
        </View>
      </View>
    </Seite>
  );
}
