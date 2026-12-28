# Arbeitsregeln für Claude

## Zu Beginn jedes Chats

1. **`README.md` lesen:** Stand, nächster Schritt, offene Fragen, Wegweiser.
2. Den aktuellen Stand im Repo prüfen, bevor etwas geplant wird.
3. `docs/SPIEL.md` lesen, sobald es um Spielinhalte geht.
4. `docs/archiv/` nicht komplett lesen, sondern gezielt durchsuchen, wenn es um Früheres geht.

## Zusammenarbeit

- Auf Deutsch antworten. Tobias programmiert nicht selbst: verständlich erklären, Klickwege Schritt für Schritt beschreiben.
- **Erst planen, dann Tobias' OK abwarten, dann programmieren.** Das gilt für jede Änderung am Spiel, auch an Daten und Tests.
- Jeder Arbeitsschritt ist eine eigene kleine Version mit Versionsnummer.
- Ist eine Spielidee unklar, Tobias an den Skill „Grill Me“ erinnern.

## Ablauf je Version

1. **Planen:** Ziel, was sich ändert, offene Fragen. OK abwarten.
2. **Umsetzen** auf einem Arbeitsbranch.
3. **Prüfen:** automatische Tests und bei Spielcode ein echter Durchlauf im Browser mit Maus und Tastatur am PC-Bildschirm. Screenshots ansehen.
4. **Dokumentieren** (siehe unten).
5. **Nach `main` mergen,** ohne noch einmal zu fragen, wenn der Plan ein OK hat und die Prüfung geklappt hat. Jede Version ist ein eigener Merge-Commit mit der Nummer im Titel, zum Beispiel `v0.2.0: …`. So lässt sich jede ältere Version wiederherstellen.
6. **Live prüfen:** Der Live-Link kommt über GitHub Pages aus `main`. Unter GitHub Actions nachsehen, ob „pages build and deployment“ erfolgreich war.

**Versionsnummern `vA.B.C`:** `A` bleibt 0 bis zur ersten rund spielbaren Fassung (v1.0.0). `B` steigt bei jedem Arbeitsschritt, `C` bei einer reinen Fehlerkorrektur oder reinen Doku-Version.

## Doku bei jeder Version

- **`README.md`:** Stand-Tabelle und offene Fragen aktualisieren. Kurz halten, Erledigtes streichen.
- **`docs/SPIEL.md`:** betroffenen Text ersetzen. Hier steht nur, was aktuell gilt.
- **`docs/archiv/VERSIONEN.md`:** neuer Eintrag oben mit Datum, was, warum und wie geprüft. Der Plan steht kurz mit dabei.
- **`docs/archiv/ENTSCHEIDUNGEN.md`:** neue Zeile unten. Alte Zeilen nie löschen. Wird eine Entscheidung geändert, kommt eine neue Zeile dazu, die auf die alte verweist.
- **`docs/archiv/RUECKMELDUNGEN.md`:** neuer Eintrag oben, von Claude zusammengefasst. Keine wörtlichen Zitate, das Repo ist öffentlich.
- **Nichts darf verloren gehen:** Bringt ein Chat nur Feedback oder Planung, das als kleine Doku-Version festhalten.

## Technische Regeln

- **Technik:** Browser mit three.js. Veröffentlicht wird kostenlos als Browserspiel, zum Beispiel auf itch.io (Einzelheiten in `docs/SPIEL.md`), nicht auf Steam. PC im Querformat mit Maus und Tastatur, keine Mobile-Version. Tobias spielt auch am Tablet (Galaxy Tab S9) mit Tastatur und S Pen: Alles muss auch mit dem Stift bedienbar sein.
- **three.js** liegt fest in `vendor/`, es gibt keinen Build-Schritt.
- **Versionsnummer** immer mit `node werkzeuge/version.mjs 0.3.0` setzen, auch nach jeder neuen Datei in `src/` aufrufen (dann ohne Nummer). Sonst mischt der Browser alte und neue Dateien.
- **Paket für itch.io:** `node werkzeuge/paket.mjs` packt die ZIP-Datei nach `paket/`. Nach jeder Version, die auf itch.io soll, an Tobias schicken. In `src/`, `assets/` und `index.html` darf nie sein Name oder ein Link auf GitHub stehen.
- **Texte:** Jeder angezeigte Text steht auf Deutsch in `L('…')` und auf Englisch in `src/daten/englisch.js`. Im Spiel sagt niemand „Eiffelturm“. Ein Test prüft beides.
- **Tests:** `npm test` (Regeln, Sekunden) und `npm run test:browser` (echter Browser, etwa eine Minute). `node tests/browser/bilder.cjs` macht Bilder aller Arbeitsschritte nach `test-output/`.
- **Trennung:** `src/regeln/` kennt weder 3D noch Oberfläche und läuft auch ohne Browser. Preise, Zeiten und Mengen stehen nur in `src/daten/`.
- **Assets:** Das Spiel lädt nur aus `assets/`, nie aus `lager/`. Nur gebrauchte Modelle und Sounds hineinkopieren, je Paket ein Unterordner mit `License.txt` und, falls vorhanden, `Textures/`. Dateien im Lager nicht verändern.
- **Dateinamen:** klein geschrieben, ohne Umlaute und Leerzeichen. Der Live-Link unterscheidet Groß- und Kleinschreibung.
- **Repo-Name:** `EIffelturm-Spiel` mit großem I an zweiter Stelle.
- **Rechtliches:** keine nächtliche Beleuchtung des Turms, weder im Spiel noch in Bildern (laut Betreiber geschützt). Der Turm bei Tag ist frei nutzbar.
- **Andere Spiele** dienen nur als Vergleich für Mechaniken und Zahlen: eigene Namen, eigene Texte, eigene Grafik.
- Träger und Turm baut Claude selbst. Kenney-Modelle dürfen zerlegt und neu zusammengesetzt werden.
