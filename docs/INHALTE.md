# Eine neue Lektion anlegen

Dafür brauchst du keinen Code, nur JSON-Dateien.

1. `src/content/lektionen/gehaltsabrechnung.json` kopieren, umbenennen und `id` und `titel` ändern.
2. In `src/content/stadt.json` beim passenden Gebäude `"lektion": "deine-id"` eintragen. Das Gebäude ist damit spielbar.
3. Optional Demo-Antworten in `src/content/fragen/` anlegen, mit `"lektion": "deine-id"`.
4. `npm run inhalte` ausführen.

## Aufbau

- `einstieg`: Alltagssituation, ein Gedanke pro Karte
- `erklaerung`: Erklärkarten, gern mit `bild` (`konto`, `balken`, `abrechnung`, `haelften`)
- `fragen`: 5 bis 7 Fragen. `wiederholung` gehört zu Stufe 2, `profi` zu Stufe 3.
- Jede Frage braucht `nochmal`: dieselbe Idee in anderer Form. Sie erscheint nach einer falschen Antwort.
- `gelernt`: kurze Sätze für den Abschluss und das Gebäude

| `art` | Felder |
| --- | --- |
| `auswahl` | `antworten`, jede mit `text` und `warum`, genau eine mit `"richtig": true` |
| `zuordnen` | `paare`, `warum` |
| `sortieren` | `reihenfolge` in richtiger Folge, `warum` |
| `luecke` | `satz` mit `___`, `woerter`, `richtig`, `warum` |
| `rechnung` | `zeilen`, `ergebnis`, `einheit`, `tipp`, `warum` |

## Zahlen, die sich ändern

Beitragssätze und Freibeträge stehen mit Quelle und Stand in `src/content/werte.json`. Was nicht an einer offiziellen Quelle geprüft ist, bekommt `"status": "PRÜFEN"` und ist in der App so markiert. Beispielrechnungen brauchen `beispiel`.

**Jeden Januar** die Werte neu prüfen, `abgerufen` ändern und die Beispiele anpassen.
