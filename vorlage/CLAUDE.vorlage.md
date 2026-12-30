# Arbeitsregeln für Claude

## Zu Beginn jedes Chats

1. **`README.md` lesen:** Stand, nächster Schritt, offene Fragen, Wegweiser.
2. Den aktuellen Stand im Repo prüfen, bevor etwas geplant wird.
3. Nur lesen, was man für die Aufgabe braucht: bei Spielinhalten die passende Datei in `docs/spiel/`, bei Code `docs/bauplan.md`. `docs/archiv/` nur gezielt durchsuchen.

## Zusammenarbeit

- Auf Deutsch antworten. Tobias programmiert nicht selbst: verständlich erklären, Klickwege Schritt für Schritt beschreiben.
- **Erst planen, dann Tobias' OK abwarten, dann programmieren.** Das gilt für jede Änderung am Spiel.
- Jeder Arbeitsschritt ist eine eigene kleine Version mit Versionsnummer.
- Solange in `docs/startfragen.md` etwas Wichtiges offen ist, wird nur am Prototyp gebaut.
- Ist eine Spielidee unklar, Tobias an den Skill „Grill Me“ erinnern.

## Ablauf je Version

1. **Planen:** Ziel, was sich ändert, offene Fragen. OK abwarten.
2. **Umsetzen** auf einem Arbeitsbranch.
3. **Prüfen:** `npm test` und `npm run test:browser`. Screenshots in `test-output/` ansehen.
4. **Dokumentieren** (siehe unten).
5. **Nach `main` mergen,** ohne noch einmal zu fragen, wenn der Plan ein OK hat und die Prüfung geklappt hat. Jede Version ist ein eigener Merge-Commit mit der Nummer im Titel, zum Beispiel `v0.2.0: …`.
6. **Live prüfen,** falls es einen Live-Link gibt.

**Versionsnummern `vA.B.C`:** `A` bleibt 0 bis zur ersten rund spielbaren Fassung. `B` steigt bei jedem Arbeitsschritt, `C` bei einer reinen Fehlerkorrektur.

## Doku

Rückmeldungen und Planung aus einem Chat werden gesammelt und kommen mit der nächsten Version ins Repo. Eine eigene Doku-Version gibt es nur, wenn der Chat sonst ohne Ergebnis endet.

- **`README.md`:** Stand und offene Fragen. Höchstens eine Bildschirmseite, Erledigtes streichen.
- **`docs/spiel/`:** eine Datei je Thema, höchstens etwa 1.500 Wörter. Hier steht nur, was aktuell gilt.
- **`docs/archiv/versionen.md`:** neuer Eintrag oben, höchstens fünf Zeilen.
- **`docs/archiv/entscheidungen.md`:** neue Zeile unten. Alte Zeilen nie löschen, sondern auf sie verweisen.
- **`docs/archiv/rueckmeldungen.md`:** neuer Eintrag oben, zusammengefasst. Keine wörtlichen Zitate, falls das Repo öffentlich ist.

## Technische Regeln

- **Technik:** Browser mit three.js, fest in `vendor/`, kein Build-Schritt.
- **Schichten:** Wer wen benutzen darf, steht in `docs/bauplan.md` und wird in `tests/aufbau.test.js` geprüft. Schlägt der Test an, den Code verschieben, nicht den Test lockern.
- **Zahlen** (Preise, Zeiten, Mengen) stehen nur in `src/daten/`.
- **Versionsnummer** immer mit `node werkzeuge/version.mjs 0.2.0` setzen, auch nach jeder neuen Datei in `src/` aufrufen (dann ohne Nummer). Sonst mischt der Browser alte und neue Dateien.
- **Spielstand:** Ändert sich sein Aufbau, steigt `FASSUNG`, und in `regeln/speichern.js` kommt ein Umzug dazu. Den Namen im Browser (`KENNUNG`) nie ändern, sobald jemand spielt.
- **Texte:** Jeder angezeigte Text steht auf Deutsch in `L('…')` und auf Englisch in `src/texte/englisch.js`.
- **Assets:** nur, was wirklich gebraucht wird, je Paket ein Unterordner mit `License.txt`.
- **Paket für itch.io:** `node werkzeuge/paket.mjs`. Darin stehen weder Tobias' Name noch ein Link auf GitHub.
- **Dateinamen:** klein, ohne Umlaute und Leerzeichen.
