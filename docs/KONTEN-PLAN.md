# Konten, Freunde, Erfolge: der Plan

Stand: 27. Dezember 2026. **Gebaut und mit einer lokalen Testdatenbank geprüft.** Einrichten: [EINRICHTEN.md](EINRICHTEN.md). Noch offen: Mitteilungen über neue Anfragen und Geschenke, Apple- und Google-Anmeldung im echten Einsatz, ein Platz im Netz für die Webseite zum Löschen des Kontos.


**Stand 28.12.2026:** In der App heißen Follower jetzt „Nachbarn“. Man sucht sie im Profil über den genauen Nutzernamen, sieht dort Anfragen und besucht ihre Städte. Ein Konto kann man schon vor der ersten Lektion anlegen, Pflicht wird es wie bisher erst danach. An den Zugriffsregeln hat sich nichts geändert.

## Drei Entscheidungen

1. **Kontopflicht: nach der ersten Lektion. So hast du entschieden.** Die erste Lektion ist frei, danach braucht es ein Konto. Das Risiko bleibt: Apple schreibt, dass Apps ohne wesentliche Konto-Funktionen auch ohne Anmeldung laufen müssen ([Regel 5.1.1](https://developer.apple.com/app-store/review/guidelines/)). Lernen allein braucht kein Konto, das kann zur Ablehnung führen. Der Schalter `kontopflicht` lässt sich ohne App-Update auf `aus` stellen.
2. **Nicht alles lässt sich gegen Schummeln schützen.** Wer offline lernt, dessen Antworten sieht der Server nicht. Er prüft Reihenfolge, Tempo und Höchstmengen und vergibt feste Beträge. Ein Bastler könnte trotzdem eine Lektion vortäuschen. Da Groschen keinen Geldwert haben und es kein Ranking gibt, halte ich das für vertretbar.
3. **Schwache Fragen bleiben auf dem Gerät.** Welche Fragen bei dir wackeln, wird nicht hochgeladen. Das schützt am besten. Der Nachteil: Auf einem neuen Handy fängt der Übungsmix ohne dieses Wissen an.

## 1. Datenmodell in einfacher Sprache

Jede Zeile ist eine Tabelle, also eine Art Liste auf dem Server.

| Tabelle | Was drinsteht | Wichtigste Regel |
| --- | --- | --- |
| `profiles` | Nutzername (nach der Anmeldung fest), Avatar-Bausteine, privat oder öffentlich, bis zu 3 angeheftete Erfolge | Nutzername nur einmal, Groß- und Kleinschreibung egal |
| `privacy_settings` | Wer Stadt, Erfolge und Aktivität sieht | „Alle“ geht nur bei öffentlichem Profil |
| `consents` | Bestätigung „mindestens 16“ und der Nutzungsregeln mit Zeitpunkt | Kein Geburtsdatum |
| `lesson_progress` | Welche Lektion in welcher Stufe geschafft ist | Pro Person, Lektion und Stufe nur einmal |
| `city_buildings` | Gebäude und Stufe | Stufe kann nur steigen |
| `city_items` | Gekaufte Deko | Jede Deko nur einmal |
| `coin_transactions` | Jede Buchung einzeln | Kontostand ist immer die Summe, nie ein eigenes Feld |
| `achievements` | Liste aller Abzeichen | Nur lesbar |
| `user_achievements` | Wer welches Abzeichen wann bekam | Pro Person nur einmal, vergibt nur der Server und erst nach der Sonderaufgabe |
| `follows` | Wer wem folgt, „angefragt“ oder „bestätigt“ | Nicht sich selbst, nicht doppelt |
| `blocks` | Wer wen blockiert | Löscht das Folgen in beide Richtungen sofort |
| `reports` | Meldungen mit festem Grund | Kein freies Textfeld |
| `activities` | „Lena hat das Bankhaus gebaut“ | Schreibt nur der Server, wird nach 60 Tagen gelöscht |
| `reactions` | „Stark!“, „Glückwunsch!“, „Schöne Stadt!“ | Eine pro Person und Aktivität |
| `entitlements` | Pro-Status | Schreibt nur der Server |
| `admins` | Wer Meldungen bearbeiten darf | Von Hand im Dashboard eingetragen |
| `rate_events` | Zähler gegen Massenanfragen | Wird nach kurzer Zeit gelöscht |
| `app_config` | Zentrale Schalter, zum Beispiel die Kontopflicht | Alle dürfen lesen, nur du änderst |

Was dein Vorschlag nicht hatte und ich ergänzt habe: `consents`, `entitlements`, `admins`, `rate_events`, `app_config`.

Tabellen für gemeinsame Ziele gibt es auf dem Server, die App zeigt sie gerade nicht.

**Nutzername:** Er wird einmal bei der Anmeldung gewählt. Nur wer nach einer Meldung einen Gast-Namen bekommen hat, wählt noch einmal neu.

**Passwort:** Es lässt sich nur über einen Code aus der E-Mail ändern.

**Sonderaufgaben:** Der Server prüft, ob die Voraussetzung erfüllt ist. Die Antworten selbst prüft er wie bei den Lektionen nicht.

**Lerntage:** Für die Wochen-Scheine merkt sich der Server je Woche, an welchen Wochentagen gelernt wurde, ohne Uhrzeit. Andere sehen das nie, es steht im Datenexport und verschwindet mit dem Konto.

**Flamme:** Der Server merkt sich nur vier Werte: Länge, Rekord, Anzahl der Lerntage und den letzten Lerntag. Sie bringt weder Groschen noch Abzeichen und ist für andere nie sichtbar, auch nicht für bestätigte Follower. Welche Outfits jemand trägt, bleibt auf dem Gerät.

**Übungsbonus:** Die erste Übungsrunde am Tag bringt 20 Groschen extra. Der Server bucht ihn je Kalendertag höchstens einmal, nie für die Zukunft und nie für die Zeit vor dem Konto. Offline geübte Tage kommen beim Abgleich nach.

**Nicht gespeichert werden:** Geburtsdatum, Klarname, Standort, Kontakte, falsche Antworten, KI-Fragen und Eingaben in den Rechnern. Auch die erledigten Schritte im echten Leben bleiben auf dem Gerät. Der Server erfährt nur ihre Anzahl, höchstens eine je geschaffter Lektion, damit das Abzeichen dafür möglich ist.

## 2. Wer darf was sehen?

Grundregel: Alles ist verboten, bis eine Regel es erlaubt. Das steht in der Datenbank selbst. Auch eine nachgebaute App kommt nicht daran vorbei.

| | Ich | Bestätigte Follower | Fremde, Profil öffentlich | Fremde, Profil privat | Blockiert |
| --- | --- | --- | --- | --- | --- |
| Avatar, Nutzername | ja | ja | ja | ja | nein |
| Follower-Zahl | ja | ja | ja | nein | nein |
| Stadt, Viertel | ja | ja, abschaltbar | nur bei „Alle“ | nein | nein |
| Erfolge | ja | ja, abschaltbar | nur bei „Alle“ | nein | nein |
| Aktivität | ja | nur wenn eingeschaltet | nur bei „Alle“ | nein | nein |
| Groschen, Deko-Käufe als Liste | ja | nein | nein | nein | nein |
| E-Mail, Pro-Status | ja | nein | nein | nein | nein |

- **Aktivität ist anfangs aus.** Du hast nur für Stadt und Erfolge einen Standard genannt. Wann jemand lernt, verrät mehr als ein Abzeichen, darum würde ich fragen, bevor es sichtbar wird.
- **Blockierte merken nichts.** Sie sehen dasselbe wie bei einem Namen, den es nicht gibt.
- **Wechsel auf privat:** Bestehende Follower bleiben, „Alle“ springt überall auf „Follower“.
- **Follower-Listen** sieht nur die Person selbst. Andere sehen höchstens die Zahl.
- **Admin-Ansicht:** Zeigt Meldung, Grund und Profil. Möglich sind ablehnen, Namen zurücksetzen und Konto sperren. Zugang nur mit zweitem Faktor.

### Was nur der Server darf

Groschen, Gebäude, Abzeichen, Aktivitäten und Pro-Status schreibt die App nie direkt. Sie meldet „Lektion Miete geschafft“. Der Server prüft und bucht nach denselben Regeln wie heute in `src/state/regeln.ts` und `erfolge.ts`.

## 3. Offline lernen und abgleichen

1. Du lernst. Die App speichert sofort auf dem Gerät und legt ein Ereignis mit eigener Kennung in eine Warteliste.
2. Mit Internet schickt sie die Warteliste.
3. Der Server prüft: Gibt es die Lektion? Stimmt die Reihenfolge der Stufen? War das Tempo menschenmöglich?
4. Er bucht. Kommt dasselbe Ereignis zweimal an, passiert beim zweiten Mal nichts.
5. Die App übernimmt den Stand des Servers.

**Belohnungen doppelt? Geht nicht.** Die erste Belohnung pro Lektion und Stufe hat in der Datenbank einen eindeutigen Schlüssel. Die kleinen Groschen fürs Üben haben eine Obergrenze pro Tag.

**Übernahme beim ersten Anmelden:**
- Bei Gebäuden gewinnt immer die höhere Stufe, auch bei zwei Geräten.
- Gekaufte Deko bleibt.
- Groschen werden aus den geschafften Stufen neu berechnet. Groschen fürs Üben kommen einmalig dazu, bis zu einer großzügigen Grenze.
- Der Stand auf dem Gerät wird erst ersetzt, wenn der Server alles bestätigt hat. Vorher bleibt eine Kopie.

## 4. Ablauf der Bildschirme

**Zum Konto**
1. Erste Lektion ohne Konto, erstes Gebäude wird gebaut.
2. Karte: „Sichere deine Stadt und finde deine Freunde.“ Knöpfe „Konto anlegen“ und „Später“.
3. Konto anlegen: E-Mail und Passwort, danach ein 6-stelliger Code aus der Mail. Später auch Apple oder Google. Dazu das Häkchen „Ich bin mindestens 16“ und die Regeln.
4. Nutzername, mit sofortiger Prüfung.
5. Avatar bauen: Farbe, Gesicht, Hut, Hintergrund. Alles im Groschen-Stil.
6. Sichtbarkeit, privat ist vorausgewählt:
   - *Privat:* „Wer dir folgen will, fragt dich vorher.“
   - *Öffentlich:* „Alle auf Groschen können dir folgen und sehen, was du freigibst.“
7. Freunde einladen, überspringbar.

Wer „Später“ tippt, sieht die Karte erst wieder nach dem ersten fertigen Viertel und in den Einstellungen. Nicht nach jeder Lektion.

**Freunde als Reise in andere Städte**
- **Bahnhof:** ein neues Gebäude am Rand der Stadt. Hier fährst du zu Freunden, beantwortest Anfragen und findest Leute über Namen, Link oder QR-Code.
- **Besuch:** Du stehst in der Stadt der anderen Person. Ihr Avatar begrüßt dich. Ansehen ja, verändern nein.
- **Profil:** ein Rathausplatz mit Avatar, angehefteten Abzeichen, Vierteln und Zahlen.
- **Neuigkeiten:** Postkarten aus anderen Städten, mit festen Reaktionen. Kein endloser Strom, nach 20 Karten ist Schluss.

**Leer, Laden, Fehler, Offline**

| Zustand | Was man sieht |
| --- | --- |
| Noch keine Freunde | Leerer Bahnsteig, Groschen wartet mit Koffer. „Noch keiner da. Lad jemanden ein oder genieß die Ruhe.“ |
| Laden | Die Umrisse der Stadt, keine Drehscheibe |
| Fehler | „Das hat nicht geklappt. Deine Stadt ist sicher.“ Knopf „Nochmal“ |
| Offline | Lernen geht normal weiter. Bahnhof: „Gerade fährt kein Zug. Sobald du Netz hast, geht es weiter.“ |

**Kontopflicht-Schalter** in `app_config`: `nach_erster_lektion` (eingestellt), `nach_erstem_viertel`, `aus`. Wer angemeldet ist, lernt auch ohne Internet weiter. Wer noch kein Konto hat, braucht nach der ersten Lektion kurz Internet.

**Löschen und mitnehmen**
- „Meine Daten“ erzeugt eine Datei mit allem, was der Server über dich weiß.
- „Konto löschen“ fragt einmal nach und löscht dann alles, auch Folgen, Reaktionen und Aktivitäten. Danach kannst du wählen, ob die Stadt auf dem Gerät bleibt.

## 5. Schutz vor Missbrauch

- **Namen:** Sperrliste für Beleidigungen und offizielle Wörter wie „Groschen“, „Support“, „Admin“ oder Banknamen. Die Prüfung erkennt auch Tricks wie `Supp0rt`. Sie läuft auf dem Server. Kein Filter findet alles, darum gibt es das Melden.
- **Grenzen als Startwerte:** 30 Suchen pro Stunde, 30 Anfragen pro Tag, 10 Meldungen pro Tag. Dazu die Grenzen von Supabase für Anmeldecodes.
- **Abgelehnt heißt Ruhe:** Dieselbe Person kann erst nach 30 Tagen wieder anfragen.
- **Schlüssel:** In die App kommt nur der öffentliche Schlüssel (`publishable key`). Der geheime Schlüssel umgeht alle Regeln und bleibt auf dem Server.
- **Minderjährige:** Wir kennen das Alter nicht genau. Darum gelten die vorsichtigen Voreinstellungen für alle.

## 6. Was du einrichten musst

Schick mir nie Passwörter oder geheime Schlüssel in den Chat.

### Supabase, zuerst
1. Auf supabase.com ein Konto anlegen und die Zwei-Faktor-Anmeldung einschalten.
2. Neues Projekt `groschen-test` anlegen. Region ausdrücklich **Central EU (Frankfurt), `eu-central-1`**. Später lässt sie sich nicht einfach ändern.
3. Das Datenbank-Passwort im Passwortmanager speichern.
4. Unter API Keys den **publishable key** und die Projekt-Adresse kopieren. Nur diese beiden dürfen in die App. Der `secret key` bleibt, wo er ist.
5. Den Auftragsverarbeitungsvertrag (DPA) im Dashboard abschließen, bevor echte Menschen die App nutzen.
6. Vor dem Start einen eigenen E-Mail-Versand (SMTP) mit eigener Domain verbinden. Der eingebaute schafft laut [Supabase](https://supabase.com/docs/guides/deployment/going-into-prod) nur 2 Mails pro Stunde.

### Apple, erst wenn wir Apple-Anmeldung testen
1. Im Apple Developer Program anmelden (kostenpflichtig, jährlich).
2. Eine App-ID anlegen und „Sign in with Apple“ einschalten. Die endgültige Kennung legen wir vorher zusammen fest, zurzeit steht `app.groschen.prototyp` in `app.json`.
3. Einen Schlüssel für „Sign in with Apple“ erzeugen. Du bekommst eine `.p8`-Datei, die sich nur einmal laden lässt. Du trägst sie selbst als Geheimnis bei Supabase ein. Wir brauchen sie auch, um die Anmeldung beim Löschen des Kontos zu widerrufen.

### Google, erst wenn wir Google-Anmeldung testen
1. In der Google Cloud Console ein Projekt „Groschen“ anlegen.
2. Den Zustimmungsbildschirm ausfüllen. Nur E-Mail und Grundprofil anfragen.
3. Zugangsdaten für Web, iOS und Android anlegen. Die Client-IDs sind nicht geheim, das Web-Secret trägst du selbst bei Supabase ein.
4. Für den Store zusätzlich ein Play-Console-Konto anlegen.

Zum Anfangen reicht Supabase. E-Mail und Passwort laufen ohne Apple und Google, und auch in Expo Go. Für die Anmeldung mit Google und Apple rechne ich mit einer eigenen Testversion der App statt Expo Go.

## 7. Regeln der Stores

| Thema | Was gilt | Folge für uns |
| --- | --- | --- |
| Kontopflicht | Apple: ohne wesentliche Konto-Funktionen muss die App ohne Anmeldung nutzbar sein | Pflicht ist an. Lehnt Apple ab, Schalter auf `aus` |
| Konto löschen | [Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app): in der App möglich. [Google](https://support.google.com/googleplay/android-developer/answer/13327111?hl=en): in der App **und** über einen Link im Web | Die Webseite ist gebaut (`web/konto-loeschen`), sie muss noch ins Netz |
| Google-Anmeldung | Apple 4.8: dazu eine gleichwertige, datensparsame Anmeldung | Apple-Anmeldung kommt mit |
| Inhalte von Nutzern | Apple 1.2: Filter, Melden mit zeitnaher Reaktion, Blockieren, Kontaktdaten. [Google](https://support.google.com/googleplay/android-developer/answer/9876937?hl=en): Regeln vorher bestätigen lassen | Alles eingeplant. Du musst Meldungen wirklich bearbeiten |
| Alter | Beide: Zielgruppe und Altersfragen ehrlich ausfüllen ([Google](https://support.google.com/googleplay/android-developer/answer/9893335?hl=en)) | 16 bis 25 angeben |

## 8. Reihenfolge beim Bauen

1. Datenbank, Regeln und automatische Tests für die Regeln
2. Konto mit E-Mail und Passwort, Nutzername, Avatar, Löschen, Export
3. Abgleich
4. Profil und Sichtbarkeit
5. Folgen, Blockieren, Melden, Admin-Ansicht
6. Erfolge vom Server, Anheften
7. Aktivitäten, Reaktionen, freiwillige Mitteilungen
8. Apple und Google
9. Gemeinsame Ziele, zum Beispiel ein Park
10. Ganzer Weg mit zwei erfundenen Testnutzern

Schritt 1 kann ich ohne dein Supabase-Projekt anfangen, mit einer Testdatenbank in meiner Umgebung.

**Diese Tests müssen bestehen:** Fremde sehen nichts von privaten Profilen. Bestätigte Follower sehen freigegebene Erfolge. Blockierte sehen nichts. Niemand gibt sich selbst Groschen, Erfolge oder Pro. Niemand folgt sich selbst oder doppelt. Gelöschte Konten sind in jeder Tabelle weg.

## 9. Offene Risiken

- **Du wirst Betreiber.** Meldungen müssen jemand lesen, auch im Urlaub.
- **Falsches Alter:** Ein Häkchen kann jeder setzen. Jüngere werden durchrutschen.
- **Mobbing ohne Worte:** Auch Namen und Anfragen können verletzen. Filter, Grenzen und Blockieren verringern das nur.
- **Sicherungskopien:** Ein gelöschtes Konto kann noch für begrenzte Zeit in Backups stecken. Das gehört in die Datenschutzerklärung.
- **Kosten:** Supabase, E-Mail-Versand, Apple und Domain kosten laufend Geld. Aktuelle Preise bitte auf den Seiten prüfen.
- **Lerninhalte:** Einige Zahlen tragen noch PRÜFEN. Eine Fachperson sollte alle Lektionen einmal lesen.

## 10. Vor dem Start von einem Anwalt prüfen lassen

Diese Liste stammt aus meinem allgemeinen Wissen. Sie ersetzt keine Beratung.

- **Datenschutz:** Rechtsgrundlagen, Datenschutzerklärung in einfacher Sprache, Einwilligung ab 16 (Art. 8 DSGVO), Verträge mit Supabase und dem E-Mail-Dienst, mögliche Übermittlung in die USA, Verzeichnis der Verarbeitungen, Bedarf einer Datenschutz-Folgenabschätzung
- **Jugendschutz:** Pflichten einer Plattform mit Profilen für Minderjährige, Voreinstellungen, Meldewege, Alterskennzeichnung
- **Digital Services Act:** Melde- und Beschwerdewege, Kontaktstelle, Schutz Minderjähriger, Ausnahmen für kleine Unternehmen
- **Verträge:** Nutzungsbedingungen, vor allem mit 16- und 17-Jährigen, und später das Pro-Abo
- **Impressum und Unternehmensform**, auch mit Blick auf Nebentätigkeit und Ausbildungsbetrieb
- **Marke:** Ob „Groschen“ und der Slogan frei sind
- **Inhalte:** Abgrenzung zu Anlage-, Steuer- und Rechtsberatung, besonders wenn eine echte KI antwortet
- **Barrierefreiheit:** Ob das Barrierefreiheitsstärkungsgesetz für dich gilt

## Nachtrag: Zubehör am Avatar

Gekauftes Zubehör zeigt auch der eigene Avatar, also sehen es andere. `zubehoer_anlegen` übernimmt nur Teile, die in `city_items` stehen, höchstens vier. `profil_aendern` lässt das Zubehör unverändert. Der Startbaukasten bietet je drei Möglichkeiten, ältere Avatare bleiben gültig.

## Nachtrag: Bahnhof
- **Wer sieht ihn?** Stufe und Schmuck sehen nur Leute, die auch die Stadt sehen dürfen. Fremde sehen bei privaten Profilen weiter nur Avatar und Nutzernamen.
- **Wer vergibt?** Der Server prüft bei jedem Kauf Scheine, Groschen, Stufe und gelernte Gebäude. Aufstellen lässt sich nur, was gekauft ist.
- **Groschen für echtes Geld** sind nicht gebaut. Dafür nötig: In-App-Käufe von Apple und Google, Prüfung der Belege auf dem Server, ein Guthaben, das nicht verfällt, Preise in Euro neben den Groschen, Widerrufsrecht und eine klare Regel für Minderjährige. Vorher zum Anwalt. Scheine bleiben unverkäuflich.
