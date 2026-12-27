import { useState } from 'react';
import { Text, View } from 'react-native';
import { alsFehler, server } from '@/konto/dienst';
import { useAktion, useLaden } from '@/konto/laden';
import { Fehler, Feld, Laden, Person, Zustand } from '@/konto/Teile';
import { GRUND } from '@/konto/worte';
import { Knopf } from '@/ui/Bausteine';
import { Qr } from '@/ui/Qr';
import { Seite } from '@/ui/Seite';
import { useThema } from '@/ui/Thema';
import { F, T } from '@/ui/theme';

/** Nur für das Team. Die Rechte prüft der Server: Eintrag in intern.admins und zweiter Faktor. */
export default function Meldungen() {
  useThema();
  const l = useLaden(async () => { try { return { liste: await server.meldungen() }; } catch (e) { if (alsFehler(e).art === 'zweiter_faktor') return { faktor: await server.faktor() }; throw e; } });
  const a = useAktion(), [code, setCode] = useState(''), d = l.daten;
  if (!d) return <Seite titel="Meldungen"><Laden fehler={l.fehler} neu={l.neu} was="Wird geladen" /></Seite>;
  if ('faktor' in d) return (
    <Seite titel="Meldungen" unten={<><Fehler f={a.fehler} /><Knopf text="Bestätigen" disabled={code.length !== 6 || a.laeuft || !d.faktor} onPress={() => a.los(async () => { await server.faktorPruefen(d.faktor!.id, code); setCode(''); await l.neu(); })} /></>}>
      <View style={{ gap: 18 }}>
        {d.faktor?.neu && <><Text style={T.text}>Scanne den Code mit einer Authenticator-App. Das machst du nur einmal.</Text><Qr text={d.faktor.neu.uri} label="QR-Code für die Authenticator-App" /><Text selectable style={T.klein}>Oder von Hand: {d.faktor.neu.geheim}</Text></>}
        <Feld titel="Code aus der App" value={code} onChangeText={(x) => setCode(x.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" />
      </View>
    </Seite>
  );
  const tu = (id: number, wie: Parameters<typeof server.entscheiden>[1]) => a.los(async () => { await server.entscheiden(id, wie); await l.neu(); });
  return (
    <Seite titel="Meldungen"><Fehler f={a.fehler} />
      {d.liste.length === 0 && <Zustand mimik="froh" titel="Alles ruhig." text="Keine offenen Meldungen." />}
      {d.liste.map((m) => (
        <View key={m.id} style={{ borderWidth: 2, borderColor: F.linie, borderRadius: 28, padding: 16, gap: 10, marginTop: 12 }}>
          <Person p={{ id: '', username: m.username, avatar: m.avatar, anzeige: m.anzeige }} onPress={() => {}} />
          <Text style={T.text}>{GRUND[m.grund]}{m.offen > 1 ? `, ${m.offen} offene Meldungen` : ''}</Text><Text style={T.klein}>{new Date(m.am).toLocaleString('de-DE')}</Text>
          <Knopf art="leise" text="Alles in Ordnung" onPress={() => tu(m.id, 'abgelehnt')} /><Knopf art="leise" text="Namen zurücksetzen" onPress={() => tu(m.id, 'name_zurueckgesetzt')} /><Knopf text="Konto sperren" onPress={() => tu(m.id, 'gesperrt')} />
        </View>
      ))}
    </Seite>
  );
}
