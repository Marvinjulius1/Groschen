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
npm run typecheck && npm run lint && npm run inhalte
```

`inhalte` prüft jede Lektion auf fehlende Angaben, rechnet die Beispiele nach und listet Werte mit PRÜFEN auf.

## Wo was liegt

| Ordner | Inhalt |
| --- | --- |
| `src/config/marke.ts` | Name, Slogan, Name der Figur. Für den Store zusätzlich `app.json` ändern. |
| `src/content/` | Lektionen, Demo-Antworten, Stadt, Deko und Werte als JSON. Anleitung: [docs/INHALTE.md](docs/INHALTE.md) |
| `src/app/` | Bildschirme (Expo Router) |
| `src/city/` | Zeichnung der Stadt und Bauanimation |
| `src/lesson/` | Ablauf einer Lektion und alle Fragetypen |
| `src/ask/dienst.ts` | „Frag Groschen“ |
| `src/state/stand.tsx` | Fortschritt, nur auf dem Gerät gespeichert |

## Echte KI anbinden

In `src/ask/dienst.ts` die letzte Zeile auf `new ServerDienst('https://dein-server')` ändern. Der Server nimmt `POST /frage` an und spricht mit der KI. **Der API-Schlüssel liegt nur auf dem Server, nie in der App.** Die Regeln gegen Anlage-, Steuer- und Rechtsberatung müssen auch auf dem Server gelten, ebenso das Tageslimit.
