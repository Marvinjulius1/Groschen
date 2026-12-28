# Konten einschalten

Ohne diese Schritte läuft Groschen wie bisher nur auf dem Gerät, ohne Konto und ohne Kontopflicht.

**Schick nie Passwörter oder geheime Schlüssel in einen Chat und leg sie nie ins Git.**

## 1. Supabase (nötig)

Stand 28.12.2026, Supabase-CLI 3.

1. Auf [supabase.com](https://supabase.com) ein Konto anlegen und die Zwei-Faktor-Anmeldung einschalten.
2. Neues Projekt `groschen-test` anlegen. Region: **Central EU (Frankfurt)**. Das Datenbank-Passwort kommt in deinen Passwortmanager.
3. **Eigenen E-Mail-Versand eintragen.** Ohne ihn schickt Supabase nur 2 Mails pro Stunde und nur an Mitglieder deines Projekts. Neue Gratis-Projekte dürfen seit Juni 2026 außerdem die Mailvorlage nicht ändern, dann käme ein Link statt eines Codes ([Supabase](https://supabase.com/changelog/46599-changes-to-email-template-customisation-on-free-tier)). Zum Testen reicht ein eigenes Gmail-Konto mit App-Passwort. Im Dashboard unter **Authentication, Emails, SMTP Settings**:
   - Host `smtp.gmail.com`, Port `465`
   - Benutzer und Absender: die Gmail-Adresse, Name: `Groschen`
   - Passwort: das App-Passwort. Es gehört nur in dieses Feld.
   Empfänger sehen diese Adresse. Vor dem Start brauchst du eine eigene Domain und einen richtigen Versanddienst.
4. Im Projektordner anmelden und das Projekt verbinden. Die Projekt-ID steht in der Adresse des Dashboards, sie ist nicht geheim.

```bash
npx supabase login
```

```bash
npx supabase link --project-ref DEINE_PROJEKT_ID
```

5. Datenbank anlegen. Der erste Befehl zeigt nur, was passieren würde. Ohne `--remote` ginge es an die lokale Testdatenbank.

```bash
npx supabase db push --remote --dry-run
```

```bash
npx supabase db push --remote
```

6. Im Dashboard unter **Authentication, Emails** die Vorlagen „Magic Link“ und „Confirm signup“ öffnen. In beide den Inhalt von `supabase/vorlagen/code.html` einsetzen, Betreff: `Dein Code für Groschen: {{ .Token }}`.
7. Bei den Einstellungen für die E-Mail-Anmeldung die Code-Länge auf **6** und die Gültigkeit auf **600 Sekunden** stellen.
8. Unter **API Keys** die Projekt-Adresse und den **publishable key** kopieren. Der `secret key` bleibt, wo er ist.
9. Im Projektordner eine Datei `.env.local` anlegen (Git ignoriert sie):

```
EXPO_PUBLIC_SUPABASE_URL=https://DEINE_PROJEKT_ID.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

10. App neu bauen: `npx expo run:ios --device --configuration Release`

`npx supabase config push` ist für dieses Projekt nicht vorgesehen: `supabase/config.jsonc` enthält Werte für die lokale Testumgebung.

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
npx supabase db push --remote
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
