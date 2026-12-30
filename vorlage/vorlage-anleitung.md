# Vorlage für das nächste Spiel

Ein kleines, fertiges Spiel ohne eigene Idee: Man läuft herum und hebt Kisten auf. Es dient nur dazu, dass alles drumherum schon läuft. Die Kisten fliegen raus, sobald das neue Spiel beginnt.

**Entstanden** aus „Build a French Tower“, Stand v1.0.2 (Dezember 2026).

## So fängst du damit an

1. Beantworte zuerst die [Startfragen](docs/startfragen.md), am besten in einem neuen Chat mit „Grill Me“. Kommt dabei heraus, dass das Spiel **nicht** im Browser läuft, zum Beispiel mit Unity, dann nimm nur die Texte mit (`CLAUDE.vorlage.md` und `docs/`), nicht den Code.
2. Lege auf GitHub ein neues, leeres Repo an.
3. Öffne einen neuen Chat, in dem **beide** Repos ausgewählt sind, und schreib:

   > Leg aus dem Ordner `vorlage/` im Repo EIffelturm-Spiel ein neues Spiel im neuen Repo an. Lies dazu `vorlage/vorlage-anleitung.md`. Es heißt „…“. Danach gehen wir die Startfragen durch. Programmiere noch nichts.

**Für Claude:** `node werkzeuge/neues-spiel.mjs <ordner> "Der Name" kurzer-name` kopiert alles, trägt den Namen überall ein und macht aus `CLAUDE.vorlage.md` die echte `CLAUDE.md`. Der Zielordner darf nur `.git` enthalten. Danach im neuen Repo `npm test` und `npm run test:browser`.

## Was drin ist

| Teil | Was es kann |
|---|---|
| `src/kern/` | Tastatur, Maus und Stift, Geräusche, Speichern im Browser, fester Takt, wiederholbarer Zufall. Kennt das Spiel nicht und bleibt gleich. |
| `src/texte/` | Deutsch und Englisch, umschaltbar im Menü |
| `src/oberflaeche/` | Startbild, Menü mit Einstellungen, Spielstand als Datei |
| `src/regeln/`, `src/daten/`, `src/welt3d/` | nur das Beispiel mit den Kisten, wird ersetzt |
| `tests/` | Regeln, Bauplan, Sprache, Paket und ein echter Durchlauf im Browser |
| `werkzeuge/` | Versionsnummer setzen, ZIP-Datei für itch.io packen |
| `.github/workflows/` | GitHub prüft jeden Stand von allein. Wirkt erst im neuen Repo und ist dort noch nicht ausprobiert. |
| `docs/` | leerer Aufbau, dazu [Startfragen](docs/startfragen.md), [Bauplan](docs/bauplan.md) und [Erfahrungen](docs/erfahrungen.md) |

## Was man sich bei Bedarf aus dem Turmspiel holen kann

Das hängt noch am Turmspiel und muss erst angepasst werden. Deshalb liegt es nicht hier, sondern in `src/` des alten Repos.

| Baustein | Datei | Aufwand |
|---|---|---|
| Schein um Glühendes, sattere Farben | `welt3d/leuchten.js` | klein |
| Wolken, Rauch, Funken, Staub | `welt3d/wolken.js`, `effekte.js`, `formen.js` | klein |
| Musik je nach Stimmung überblenden | `oberflaeche/musik.js`, `daten/musik.js` | klein |
| Holz, Stein, Eisen, Ziegel ohne Bilddateien | `welt3d/stoffe.js` | mittel, hängt an `schatten.js` |
| Weiche Schatten auf zwei Karten | `welt3d/schatten.js` | mittel |
| Bäume und Gras, Häuser, Wasser mit Spiegelung | `welt3d/pflanzen.js`, `haeuser.js`, `wasser.js`, `spiegel.js` | mittel |
| Bauen im Raster, Förderbänder, Abzweige | `regeln/bauen.js`, `transport.js`, `netz.js` | groß, eher zum Abschauen |
| Klettern, Springen, Stürzen | `regeln/klettern.js` | groß, eher zum Abschauen |
| Automatischer Mitspieler, der das Tempo misst | `tests/bot.js` | Idee mitnehmen, neu schreiben |
