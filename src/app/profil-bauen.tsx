import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { server } from '@/konto/dienst';
import { useKonto } from '@/konto/Konto';
import { useAktion } from '@/konto/laden';
import { Baukasten, Fehler, Feld } from '@/konto/Teile';
import type { MeinKonto } from '@/konto/typen';
import { ERFOLGE } from '@/state/erfolge';
import { useStand } from '@/state/stand';
import { Abzeichen } from '@/ui/Abzeichen';
import { Knopf, Tipp, Zeichen } from '@/ui/Bausteine';
import { Seite, zurueck } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

export default function ProfilBauen() {
  useThema(); const { ich } = useKonto(); return ich ? <Bauen ich={ich} /> : <Seite titel="Dein Profil"><Text style={T.neben}>Moment …</Text></Seite>; }
function Bauen({ ich }: { ich: MeinKonto }) {
  useThema();
  const { setzeIch } = useKonto(), { stand } = useStand(), a = useAktion();
  const [avatar, setAvatar] = useState(ich.avatar), [anzeige, setAnzeige] = useState(ich.anzeige), [name, setName] = useState(ich.username), [oben, setOben] = useState(ich.angeheftet);
  const hat = ERFOLGE.filter((e) => e.id in stand.erfolge);
  const speichern = async () => { if (await a.los(async () => { if (name !== ich.username) setzeIch(await server.nameAendern(name)); setzeIch(await server.profilAendern(anzeige, avatar, oben)); })) zurueck(); };
  return (
    <Seite titel="So sehen dich andere" unten={<><Fehler f={a.fehler} /><Knopf text={a.laeuft ? 'Moment …' : 'Speichern'} disabled={a.laeuft || !anzeige.trim() || name.length < 3} onPress={speichern} /></>}>
      <View style={{ gap: 26 }}>
        <Baukasten a={{ ...avatar, zubehoer: stand.traegt }} onChange={setAvatar} />
        <Tipp onPress={() => router.navigate('/shop?bereich=kleidung')} label="Kleidung und Accessoires ansehen" style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: F.feld, borderRadius: 16, padding: 16 }}>
          <Zeichen name="kleid" groesse={26} /><View style={{ flex: 1 }}><Text style={T.fett}>Mehr zum Anziehen</Text><Text style={T.klein}>{stand.traegt.length ? 'Trägst du schon. Hier wechselst du es.' : 'Caps, Ketten und Ohrhörer für deine Münze'}</Text></View><Zeichen name="weiter" groesse={20} />
        </Tipp>
        <Feld titel="Anzeigename" value={anzeige} onChangeText={setAnzeige} maxLength={24} autoComplete="off" />
        <Feld titel="Nutzername" value={name} onChangeText={(x) => setName(x.toLowerCase().replace(/\s/g, '').slice(0, 20))} autoCapitalize="none" autoCorrect={false} autoComplete="off" hinweis="Höchstens 3-mal in 30 Tagen änderbar. Alte Einladungslinks gehen danach nicht mehr." />
        {hat.length > 0 && <View style={{ gap: 12 }}>
          <Text accessibilityRole="header" style={T.titel}>Deine Lieblinge</Text><Text style={T.neben}>{oben.length} von 3 angeheftet</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{hat.map((e) => { const an = oben.includes(e.id); return <Tipp key={e.id} role="checkbox" state={{ checked: an }} label={`${e.name} anheften`} disabled={!an && oben.length >= 3} onPress={() => setOben(an ? oben.filter((x) => x !== e.id) : [...oben, e.id])} style={{ padding: 8, borderRadius: 16, borderWidth: 3, borderColor: an ? F.tinte : 'transparent', backgroundColor: an ? F.feld : F.weiss, opacity: !an && oben.length >= 3 ? 0.45 : 1 }}><Abzeichen e={e} groesse={66} /></Tipp>; })}</View>
        </View>}
      </View>
    </Seite>
  );
}
