# Eine neue Lektion anlegen

Dafür brauchst du keinen Code, nur JSON-Dateien.

1. `src/content/lektionen/gehaltsabrechnung.json` kopieren, umbenennen und `id` und `titel` ändern.
2. In `src/content/stadt.json` beim passenden Gebäude `"lektion": "deine-id"` eintragen. Das Gebäude ist damit spielbar.
3. Optional Demo-Antworten in `src/content/fragen/` anlegen, mit `"lektion": "deine-id"`.
4. `npm run inhalte` ausführen.

## Aufbau

- `einstieg`: Alltagssituation, ein Gedanke pro Karte
- `erklaerung`: Erklärkarten, gern mit `bild` (siehe unten)
- `fragen`: 5 bis 7 Fragen. `wiederholung` gehört zu Stufe 2, `profi` zu Stufe 3.
- Jede Frage braucht `nochmal`: dieselbe Idee in anderer Form. Sie erscheint nach einer falschen Antwort.
- `gelernt`: kurze Sätze für den Abschluss und das Gebäude
- `begriffe`: Fachwörter mit `name` und `text`. Sie landen automatisch im Lexikon.
- `mission`: eine echte, freiwillige Aufgabe im echten Leben. Sie darf ein paar Minuten dauern und bringt einmal 15 Groschen. Nie etwas kaufen oder abschließen lassen. Die App zeigt sie gerade nirgends an, das Feld darf fehlen.

## Fragen

| `art` | Felder |
| --- | --- |
| `auswahl` | `antworten`, jede mit `text` und `warum`, genau eine mit `"richtig": true` |
| `zuordnen` | `paare`, `warum` |
| `sortieren` | `reihenfolge` in richtiger Folge, `warum` |
| `luecke` | `satz` mit `___`, `woerter`, `richtig`, `warum` |

Groschen vermittelt Wissen, keine Rechentechnik. Frag nach Bedeutung, Folgen und dem nächsten Schritt im Alltag. Zahlen sind erlaubt, wenn man sie kennen sollte, zum Beispiel Fristen. Ausrechnen muss niemand etwas.

## Bilder auf Karten

| `art` | Zeigt |
| --- | --- |
| `balken` | Teile eines Ganzen: `teile` mit `name`, `betrag`, `text`, `farbe` |
| `zahl` | eine große Zahl: `wert`, `text`, `farbe` |
| `liste` | zwei Spalten: `zeilen`, dazu `hell` für die hervorgehobene Zeile |
| `kette` | 2 bis 4 Schritte nacheinander: `teile` |
| `linie` | ein Verlauf: `von`, `bis`, `linien` mit `name`, `farbe`, `punkte` |
| `haelften`, `konto`, `abrechnung` | zwei gleiche Teile, eine Buchung, eine Gehaltsabrechnung |

Farben: `gruen`, `blau`, `gelb`, `koralle`, `rosa`.

## Stadt, Deko und Mythen

- **Gebäude** in `stadt.json`: `platz` ist Spalte und Reihe im Viertel (0 bis 2, jeder Platz nur einmal), `hoehe` meist 0.9 bis 2.2. `form`: `haus`, `laden`, `rund`, `giebel`, `saeulen`, `stufen`.
  - Eigene Merkmale eines Gebäudes (Schild, Turm, Kran) stehen in `src/city/besonders.ts` unter seiner Kennung. Ohne Eintrag ist es ein schlichtes Haus, und ein Test erinnert daran.
  - Jedes Gebäude hat ein eigenes Wahrzeichen in `src/city/wahrzeichen.ts`, klein ab Stufe 2, groß ab Stufe 3. Ein Test erinnert daran.
  - Farben je Viertel und alles, was mit Stufe 2 und 3 dazukommt (Dachgarten, Pool, Aufzug, Kuppel), stehen in `src/city/ausbau.ts`. Stehen alle Häuser eines Viertels auf Stufe 3, bekommt der Platz ein Mosaik und goldene Masten.
- **Stadtereignisse** in `ereignisse.json`: eine erfundene Nachricht mit 3 bis 6 Stationen. `haus` ist die Kennung des Gebäudes, `pfeil` ist `hoch`, `runter` oder fehlt. Am Ende steht eine Auswahlfrage. Keine aktuellen Zahlen nennen, dann veraltet nichts. Danach `npm run katalog` ausführen.
- **Nachbarn** in `bewohner.json`: zwölf erfundene Leute mit je drei Kapiteln. Jedes Gebäude hat genau ein Kapitel (`haus`), es wird frei, sobald das Gebäude steht und das Kapitel davor erzählt ist. Die richtige Antwort steht zuerst, die App mischt. Danach `npm run katalog`.
- **Outfits und Seltenes** in `besonderes.json`: Name und Preis, bei Outfits auch der Platz (`kopf`, `augen`, `ohren` oder `hals`) und der Bereich im Shop (`kleidung` oder `accessoire`). Ein neues Stück braucht zusätzlich eine Zeichnung in `src/ui/Outfit.tsx` oder `src/city/Selten.tsx`. Danach `npm run katalog`.
- **Deko** gibt es im Laden, sobald im Viertel das erste Gebäude steht. Deko für ein Dach gibt es erst, wenn dieses Haus steht.
- **Deko** in `deko.json`: `art` ist `baum`, `beet`, `bank`, `laterne`, `brunnen`, `denkmal`, `ballon`, `hund`, `katze`, `fahrraeder`, `wagen`, `markt`, `cafe` oder `platz`. `ort` ist die Stelle im Viertel.
  - Große Stücke (`spielplatz`, `sportplatz`, `teich`, `windrad`, `riesenrad`, `buehne`) stehen im Park daneben. Ihr `ort` ist `[5.85, -6.55]` im 1., 3., 4. und 6. Viertel und `[-6.55, 5.85]` im 2. und 5. Viertel. Hohe Stücke (`windrad`, `riesenrad`) stehen etwas weiter vorn, damit das Schild sie nicht verdeckt: `[7.9, -4.5]` oder `[-4.5, 7.9]`. Je Viertel passt eins.
  - Für Dächer gibt es `fahne`, `dachgarten` und `solar`. Dort steht in `haus` die Kennung des Gebäudes, es braucht ein flaches Dach.
  - Nach Änderungen an Deko `npm run katalog` ausführen, damit der Server sie kennt.
- **Mythen** in `mythen.json` (gerade nirgends in der App zu sehen, die Datei bleibt für später): `satz`, `wahr` und `warum`.
- **Sprüche** in `sprueche.json`: was Groschen nach einer Antwort und am Ende sagt. Kurz, höchstens 26 Zeichen bei Antworten, nie hämisch.
- **Beratungsfragen** in `beratung.json`: Stichworte, bei denen „Frag Groschen“ keine Empfehlung gibt, sondern das Prinzip erklärt.
- Eine `id` nie ändern, wenn die App schon benutzt wird. Der Fortschritt hängt daran.

- **Spickzettel** in `spickzettel.json`: je Lektion genau einer. `wann` ist die Situation, in der man ihn braucht, zum Beispiel „Bevor du einen Mietvertrag unterschreibst“. `punkte` sind 3 oder 4 kurze Sätze mit höchstens 120 Zeichen. Zahlen nur, wenn sie belegt sind.
- **Quiz zu zweit** nimmt automatisch alle Auswahlfragen aus `fragen` und `wiederholung`. Nach Änderungen an Lektionen deshalb immer `npm run katalog`. Die Reihenfolge der Antworten in einer Datei bitte nicht mehr ändern, sonst passen laufende Quizze nicht.

## Zahlen, die sich ändern

Beitragssätze und Freibeträge stehen mit Quelle und Stand in `src/content/werte.json`. Was nicht an einer offiziellen Quelle geprüft ist, bekommt `"status": "PRÜFEN"` und ist in der App so markiert. Beispielrechnungen brauchen `beispiel`.

**Jeden Januar** die Werte neu prüfen, `abgerufen` ändern und die Beispiele anpassen.

## Server

Mit eingeschalteten Konten danach `npm run katalog` und `npx supabase db push --remote` ausführen, siehe [EINRICHTEN.md](EINRICHTEN.md).

## Der Bahnhof
Stufen und Schmuck stehen in `src/content/bahnhof.json`. Eine Stufe kostet `scheine` und braucht so viele gelernte `gebaeude`. Schmuck kostet Groschen (`preis`), Besonderes kostet stattdessen `scheine`. `ab` ist die Stufe, ab der es etwas gibt. Danach `npm run katalog`, sonst kennt der Server die neuen Preise nicht. Neuer Schmuck und neue Stile brauchen zusätzlich eine Zeichnung in `src/city/bahnhof.ts`, eine neue Farbe für Dach oder Zug nicht.

Die ersten drei Gebäude bringen zusammen 5 Scheine (1, 1, 3). Damit klappt der erste Ausbau am ersten Tag. Scheine sind selten: 5 für ein fertig gebautes Viertel, 10 für ein Viertel komplett auf Stufe 3, 1 je Abzeichen, 5 für 5 Lerntage in einer Woche. Ein Lerntag ist jeder Tag mit einer geschafften Lektion, Wiederholung, Profi-Aufgabe oder Übungsrunde. Sie werden nie gebucht, sondern immer aus dem Erreichten berechnet. Wer vor Januar 2027 schon Scheine hatte, behält sie als Gutschrift. Die Werte stehen in `src/config/spiel.ts` und in `intern.scheine` auf dem Server. Wer sie ändert, muss beide ändern, ein Servertest vergleicht sie.

Outfits mit `scheine` statt `preis` und die Einträge unter `leuchten` (je Viertel einer, ab einem Haus auf Stufe 3) stehen in `besonderes.json`.

Lektionen und Bauplätze kosten nie Scheine. So bleibt Lernen frei, auch falls es Scheine später für Geld gibt.
