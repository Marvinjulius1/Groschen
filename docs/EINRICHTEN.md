# Konten einschalten

Ohne diese Schritte läuft Groschen wie bisher nur auf dem Gerät, ohne Konto und ohne Kontopflicht.

**Schick nie Passwörter oder geheime Schlüssel in einen Chat und leg sie nie ins Git.**

## 1. Supabase (nötig)

1. Auf [supabase.com](https://supabase.com) ein Konto anlegen und die Zwei-Faktor-Anmeldung einschalten.
2. Neues Projekt `groschen-test` anlegen. Region: **Central EU (Frankfurt)**. Das Datenbank-Passwort kommt in deinen Passwortmanager.
3. Im Projektordner anmelden und das Projekt verbinden. Die Projekt-ID steht in der Adresse des Dashboards. Das Passwort gibst du nur im Terminal ein.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref DEINE_PROJEKT_ID
```

4. Datenbank anlegen. Der Befehl zeigt vorher, was er tut:

```bash
npx supabase db push
```

5. Im Dashboard bei **Authentication** die E-Mail-Vorlagen „Magic Link“ und „Confirm signup“ öffnen. In beide den Inhalt von `supabase/vorlagen/code.html` einsetzen, Betreff: `Dein Code für Groschen: {{ .Token }}`. Ohne diesen Schritt kommt ein Link statt eines Codes.
6. Bei den Einstellungen für die E-Mail-Anmeldung die Code-Länge auf **6** und die Gültigkeit auf **600 Sekunden** stellen.
7. Unter **API Keys** die Projekt-Adresse und den **publishable key** kopieren. Der `secret key` bleibt, wo er ist.
8. Im Projektordner eine Datei `.env.local` anlegen (Git ignoriert sie):

```
EXPO_PUBLIC_SUPABASE_URL=https://DEINE_PROJEKT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

9. App neu starten: `npx expo start --clear`

Der eingebaute E-Mail-Versand schafft laut [Supabase](https://supabase.com/docs/guides/deployment/going-into-prod) nur 2 Mails pro Stunde. Zum Ausprobieren reicht das knapp, für echte Nutzer brauchst du einen eigenen Versand (SMTP).

## 2. Schalter ohne App-Update

Im SQL Editor des Dashboards:

```sql
-- Kontopflicht: nach_erster_lektion, nach_erstem_viertel oder aus
update app_config set value = '"aus"' where key = 'kontopflicht';
```

Geräte übernehmen den Wert beim nächsten Start mit Internet.

## 3. Meldungen bearbeiten

Lege in der App dein Konto an. Dann im SQL Editor:

```sql
insert into intern.admins select id from profiles where username = 'dein_name';
```

Danach steht im Profil „Meldungen bearbeiten“. Beim ersten Mal richtest du eine Authenticator-App ein. Ohne zweiten Faktor gibt der Server nichts heraus.

## 4. Neue Lektionen

Neue Lektionen, Deko, Mythen oder Abzeichen muss auch der Server kennen, sonst gibt er keine Groschen dafür:

```bash
npm run katalog
```

```bash
npx supabase db push
```

`npm run inhalte` meldet, wenn du das vergessen hast.

## 5. Apple (später)

1. Apple Developer Program (kostenpflichtig, jährlich).
2. App-ID mit „Sign in with Apple“ anlegen. Vorher die endgültige Kennung in `app.json` festlegen.
3. In `app.json` unter `ios` die Zeile `"usesAppleSignIn": true` ergänzen und die App neu bauen.
4. In Supabase unter **Authentication, Providers** Apple einschalten und die App-ID eintragen.
5. Erst danach: `update app_config set value = '{"apple": true, "google": false}' where key = 'anmeldung';`

**Vorher noch zu bauen:** Beim Löschen eines Kontos muss auch die Apple-Anmeldung widerrufen werden. Das braucht eine kleine Serverfunktion mit deinem `.p8`-Schlüssel. Bis dahin bleibt der Schalter aus.

## 6. Google (später)

1. In der Google Cloud Console ein Projekt mit Zustimmungsbildschirm anlegen, nur E-Mail anfragen.
2. Zugangsdaten vom Typ „Web“ anlegen und Client-ID und Secret selbst in Supabase eintragen.
3. In Supabase unter **URL Configuration** `groschen://**` erlauben.
4. Den Schalter wie bei Apple umlegen. Auf dem iPhone erscheint Google nur zusammen mit Apple, weil Apple das verlangt.

## Lokal testen

Dafür braucht es Docker. Alles läuft auf deinem Rechner mit erfundenen Nutzern, nie gegen ein echtes Projekt.

```bash
npx supabase start
```

```bash
npm run test:server
```
