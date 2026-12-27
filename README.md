# Groschen

Hier fällt der Groschen. Spielbarer Prototyp einer Lern-App für Finanz-, Bank- und Wirtschaftswissen (Expo, React Native, TypeScript).

## Starten

```bash
npm install
```

```bash
npx expo start
```

Danach den QR-Code mit Expo Go öffnen (iPhone: Kamera, Android: Expo Go). Mit `w` läuft die App im Browser.

## Prüfen

```bash
npm run typecheck && npm run lint && npm run inhalte && npm test
```

`inhalte` prüft jede Lektion auf fehlende Angaben, rechnet die Beispiele nach und listet Werte mit PRÜFEN auf. `npm test` prüft die Spielregeln (Belohnungen, Abzeichen, gespeicherter Stand) und die Rechner.

## Wo was liegt

| Ordner | Inhalt |
| --- | --- |
| `src/config/marke.ts` | Name, Slogan, Name der Figur und `PRO_OFFEN`: Solange es `true` ist, sind die Pro-Viertel zum Testen offen. Für den Store zusätzlich `app.json` ändern. |
| `src/content/` | Lektionen, Demo-Antworten, Stadt, Deko und Werte als JSON. Anleitung: [docs/INHALTE.md](docs/INHALTE.md) |
| `src/app/` | Bildschirme (Expo Router) |
| `src/city/` | Zeichnung der Stadt und Bauanimation |
| `src/lesson/` | Ablauf einer Lektion und alle Fragetypen |
| `src/ask/dienst.ts` | „Frag Groschen“ |
| `src/state/regeln.ts` | Alle Spielregeln: Belohnungen, Stufen, Tageslimit. Ohne Bildschirm testbar |
| `src/state/erfolge.ts` | Abzeichen und ihre Bedingungen |
| `src/state/stand.tsx` | Speichert den Fortschritt, nur auf dem Gerät |
| `src/tools/rechnen.ts` | Formeln der Rechner |
| `tests/` | Automatische Tests |

## Wie es weitergeht

Konten, Freunde und sichtbare Erfolge sind geplant, aber noch nicht gebaut: [docs/KONTEN-PLAN.md](docs/KONTEN-PLAN.md)

## Echte KI anbinden

In `src/ask/dienst.ts` die letzte Zeile auf `new ServerDienst('https://dein-server')` ändern. Der Server nimmt `POST /frage` an und spricht mit der KI. **Der API-Schlüssel liegt nur auf dem Server, nie in der App.** Die Regeln gegen Anlage-, Steuer- und Rechtsberatung müssen auch auf dem Server gelten, ebenso das Tageslimit.
