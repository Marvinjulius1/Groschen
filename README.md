# Groschen

Hier fällt der Groschen. Spielbarer Prototyp einer Lern-App für Finanz-, Bank- und Wirtschaftswissen (Expo, React Native, TypeScript).

## Starten

```bash
npm install
```

```bash
npx expo start
```

Ohne weitere Einrichtung läuft alles nur auf dem Gerät. Konten, Freunde und die Kontopflicht nach der ersten Lektion schaltest du mit Supabase ein: [docs/EINRICHTEN.md](docs/EINRICHTEN.md)

Danach den QR-Code mit Expo Go öffnen (iPhone: Kamera, Android: Expo Go). Mit `w` läuft die App im Browser.

### Als eigene App aufs iPhone (Mac mit Xcode)

iPhone per Kabel anschließen, entsperren, „Vertrauen“ tippen und den Entwicklermodus einschalten. In Xcode unter **Settings, Accounts** mit der Apple-ID anmelden. Dann:

```bash
npx expo run:ios --device --configuration Release
```

Nach Änderungen an Icon, Ladebild oder `app.json` vorher `npx expo prebuild --platform ios --clean` ausführen, sonst bleibt das alte Icon.

So läuft die App auch ohne Mac und ohne WLAN. Zum Entwickeln mit sofortiger Aktualisierung `--configuration Release` weglassen.

## Prüfen

```bash
npm run typecheck && npm run lint && npm run inhalte && npm test
```

`inhalte` prüft jede Lektion auf fehlende Angaben, rechnet die Beispiele nach und listet Werte mit PRÜFEN auf. `npm test` prüft die Spielregeln (Belohnungen, Abzeichen, gespeicherter Stand) und die Rechner. `npm run test:server` prüft die Zugriffsregeln gegen eine lokale Supabase (`npx supabase start`, braucht Docker).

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
| `src/state/stand.tsx` | Speichert den Fortschritt auf dem Gerät |
| `src/config/konto.ts` | Kontopflicht und Serveradresse |
| `src/konto/` | Anmeldung, Abgleich und alles zu Freunden. Nur `dienst.ts` spricht mit dem Server |
| `supabase/migrations/` | Datenbank mit Zugriffsregeln und Serverfunktionen |
| `src/tools/rechnen.ts` | Formeln der Rechner |
| `tests/` | Automatische Tests |

## Konten und Freunde

Warum es so gebaut ist, offene Risiken und die Liste für den Anwalt: [docs/KONTEN-PLAN.md](docs/KONTEN-PLAN.md)

## Echte KI anbinden

In `src/ask/dienst.ts` die letzte Zeile auf `new ServerDienst('https://dein-server')` ändern. Der Server nimmt `POST /frage` an und spricht mit der KI. **Der API-Schlüssel liegt nur auf dem Server, nie in der App.** Die Regeln gegen Anlage-, Steuer- und Rechtsberatung müssen auch auf dem Server gelten, ebenso das Tageslimit.
