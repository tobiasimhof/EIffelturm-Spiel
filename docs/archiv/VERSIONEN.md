# Versionen

Neueste oben. Je Version: Datum, was, warum, wie geprüft.

## Ausblick

**Stand: v1.0.0 ist auf itch.io und öffentlich. Der ganze Turm steht, ringsum liegt Paris mit zehn versteckten Easter Eggs. Das Spiel hat Anfang, Ende und Musik, heißt „Build a French Tower“ und spricht Deutsch und Englisch.** Einzelheiten: Entscheidungen Nr. 167 bis 429.

### Als Nächstes: nach dem Launch

| Version | Was | Aufwand |
|---|---|---|
| v1.0.x | Fehler beheben, die beim Spielen auffallen | klein |
| nur bei großer Resonanz (Nr. 437) | zu zweit spielen, größerer Turm mit weltweiter Top 100, vorher eigene Fragerunde | groß |

**Hinweise zum Bauen**
- Den Namen im Speicher des Browsers (`eiffelturm-spielstand` in `ablage.js`) nie ändern, sonst sind alte Spielstände weg.
- **Nach jeder Version** kommt die neue Fassung über den Live-Link von allein an. Für itch.io `node werkzeuge/paket.mjs` aufrufen und Tobias die ZIP-Datei schicken.

**Technik zum Paket**
- `werkzeuge/paket.mjs`: welche Dateien, Prüfung (`maengel()`), ZIP ohne fremde Programme. `tests/browser/rahmen.cjs` packt es, packt es wieder aus und startet es in einem Rahmen auf einer fremden Seite, so wie itch.io.

**Technik zur Sprache**
- Im Code steht immer der deutsche Text, eingepackt in `L('…')` oder ``L`Noch ${n} Träger` `` (`src/daten/sprache.js`). Der englische steht in `src/daten/englisch.js`, mit `{0}` statt `${n}`. `{0~}` schreibt den ersten Buchstaben klein. Texte in `index.html` übersetzt `src/oberflaeche/seite.js`.
- **Jeder neue oder geänderte Text braucht seinen englischen,** sonst schlägt `tests/sprache.test.js` an. Er meldet auch Einträge, die niemand mehr benutzt.
- Bilder auf Englisch: `SPRACHE=en node tests/browser/bilder.cjs werkzeuge`, genauso `filmbilder.cjs` und `rohrbilder.cjs`.

**Technik zu den Fernrohren**
- `src/daten/fernrohr.js`: wo sie stehen, was man findet und die Texte. `src/regeln/fernrohr.js`: Blick, Trefferprüfung, `entdecke()`. `src/welt3d/funde.js`: die zehn Szenen. `src/oberflaeche/fernrohr.js`: runder Ausschnitt und Erklärung. Beim Durchschauen ist `zustand` `fernrohr`, das Spiel läuft weiter.
- `s.entdeckt` im Spielstand ist eine Liste mit den Namen der Funde (`FASSUNG` 32).
- Ansehen: `node tests/browser/rohrbilder.cjs frosch edison`.

**Technik zur Musik**
- `src/daten/musik.js`: Stücke und Momente. `src/regeln/stimmung.js`: welcher Moment gerade ist. `src/oberflaeche/musik.js`: abspielen und blenden. In den Browser-Tests ist sie mit `window.__ohneMusik` aus, nur `musik.cjs` hört hin.
- Die Originale liegen nicht im Repo. Woher sie kommen und was geändert wurde, steht in den `License.txt`. Wikimedia lässt nur wenige Downloads zu und verlangt danach zehn Minuten Pause.

**Technik zu Anfang und Ende**
- `src/daten/geschichte.js`: Texte, Zeiten, Namen und Dank. `src/oberflaeche/film.js`: Uhr, Untertitel, Geräusche und Abspann. `src/welt3d/film.js`: Kamerafahrten und wer wann was tut (`BILDER`). `src/welt3d/orte.js`: die drei Orte, sie stehen 2.000 Einheiten rechts von Paris. `src/welt3d/schlange.js`: Tisch, Tafel und Kasse. `src/welt3d/namen.js`: die 72 Namen und die 73.
- Der Ausschnitt aus „Clair de Lune“ ist 18 Sekunden lang. Wird das Ende länger, braucht es einen neuen.
- Während ein Film läuft, steht das Spiel still (`zustand` ist `film`). Gezeigt wird eine Kopie vom Spielstand, beim Anfang ein leerer.
- Ansehen: `node tests/browser/filmbilder.cjs london:1.2 pisa:2` macht Bilder von einer Stelle. Die anderen Browser-Tests schalten die Filme mit `window.__ohneFilm` ab.

**Technik zu Paris**
- `src/welt3d/paris.js`: die Stadt. `FREI` sagt, wo keine Blöcke stehen, `RINGE` und `AB`, wie genau und ab welcher Höhe gezeichnet wird, `dunstBis()`, wie weit man sieht. `src/welt3d/wahrzeichen.js`: die Bauwerke. `WIESE` ist die Grenze zum Bild aus `umgebung.js`, sie liegt mitten in einer Straße, damit man die Naht nicht sieht.
- Bauen dauert 0,2 Sekunden beim Laden. Alles zusammen hat rund 150.000 Dreiecke, davon ist höchstens ein gutes Drittel im Bild.

**Technik für den Aufzug**
- Maße in `src/daten/aufzug.js`, Regeln in `src/regeln/aufzug.js`, 3D in `src/welt3d/aufzug.js`. Der Schacht misst 2 × 2, vorn die Kabine, hinten das Wasserrad (`regeln/rad.js`, `welt3d/wasserrad.js`).
- Platz bis zur Turmmitte (von der Mittelachse bis zum nächsten Steg): Ebene 8 4,96, Ebene 10 3,80, Ebene 12 2,92, Ebene 14 2,33, Ebene 16 2,07 Einheiten. Die Bühne wird mit jeder Stufe schmaler, deshalb gibt es die feste Baufläche `BAUFELD`.
- Bandstücke oben haben einen dritten Wert: `[x, z, 'etage']` oder `[x, z, 'buehne']`. Ohne ihn liegt das Stück am Boden. Was oben gilt, steht in `src/regeln/oben.js`.

**Gemessen**
- Ein Monteur auf Stufe 5 setzt mit einer vollen Station in der Nähe 14 bis 21 Träger je Minute ein (Standard 14 bis 17, Premium 15 bis 18, Super 17 bis 20, Mythisch 19 bis 21). Ist die Station weiter weg, sind es 7 bis 14. Einer je Pfeiler schafft zusammen rund 65.
- Zwei ausgebaute Öfen mit je zwei Greifarmen liefern bis zu 60 Blöcke je Minute, vier gerechnet 120.
- Ein Kran mit Dampfwinde bringt über 2 Ebenen 88 Träger je Minute, er bremst nicht.
- Messlatte fürs Zeichnen (`node tests/browser/bilder.cjs vier hinten zwei-treppe aufzug-faehrt rad-hinten`): seit v0.60.0 508.000, 316.000, 665.000, 694.000 und 697.000 Dreiecke, vor dem runden Grafikupdate 458.000, 279.000, 643.000, 686.000 und 678.000. Die Schatten zählen nur bei jedem zweiten Bild mit, deshalb kommt manchmal viel weniger heraus. Die letzte Zahl ist die höchste gemessene, auf der ersten Etage direkt hinter dem Wasserrad. Deutlich mehr soll es nicht werden.

**Technik für Claude**
- `src/daten/turm.js`: Der Turm ist vollständig. `SCHRITTE` hat sieben Einträge, der letzte (Fahnenmast) gilt nur für den ersten Pfeiler (`an`), deshalb ist `GANZ` eine Liste. `ebenen` in einem Schritt heißt: Nach so vielen Teilen müssen erst alle vier Ecken so weit sein. `schnitt()` und `hoehe()` reichen bis zur zweiten Etage, für den Schaft gilt `SCHAFT` (`y(k)`, `halb(k)`, k von 0 bis 22). Ab `SCHAFT_TEILE` gehören immer fünf Teile zusammen (`imStueck`), ein Träger reicht für alle, `achse` sagt, wie das ganze Stück liegt.
- `src/daten/geruest.js`: Ebenen bis zur ersten Etage haben die Nummern 1 bis 32, die darüber 33 bis 64. `ebeneNr(p, stufe)` ist die eine Stelle dafür, `STEGE_JE` die Zahl je Pfeiler. Dahinter kommen ab 65 die Ebenen 17 (`UEBER`) bis 38 (`OBERSTE`), je Ebene vier. Dort hält nur die Hebebühne (`schwebt`), eine tiefer hängt der Rundgang (`RUNDGANG` in `src/daten/aufzug.js`).
- Die Spitze steht in `src/daten/spitze.js` (Stockwerke, Treppen, Wege), `src/regeln/spitze.js` (`baueBuehneAb`, `spitzeWeg`) und `src/welt3d/spitze.js`. `s.aufzug.abgebaut` sagt, dass statt der Hebebühne die dritte Etage da ist. `s.aufzug.buehne` behält ihre Höhe.
- Wege im Schaft rechnet `schaftWeg()` in `src/regeln/einsetzen.js` aus, für Pfeil, Hinweis und Monteure zugleich.
- Beide Etagen stehen in `ETAGEN` (`src/daten/geruest.js`), die Böden in der Mitte in `MITTEN` (`src/daten/aufzug.js`), die Haltestellen, die es gerade gibt, liefert `haltestellen(s)`.
- Wege: `wegAmPfeiler()` in `src/regeln/einsetzen.js` kennt mehrere Treppen und Leitern je Ebene und nimmt die kürzeste Folge. Leitern zählen nur, solange sie stehen (`leiterAuf()` in `src/regeln/aufzug.js`). `UM_HERUM` in `src/daten/aufzug.js` sagt, worum man auf der Bühne herumgeht.
- Die Mitte ist frei: Über der ersten Etage ragt kein Steg und keine Treppe näher als 1,25 Einheiten an die Mittelachse heran (Test in `tests/hinauf.test.js`). Das Loch in der ersten Etage misst 10 × 10.

**Später zur Auswahl:** die Baustelle beleben. **In weiter Ferne:** zu zweit spielen, Bestenlisten allein und zu zweit, Wertungen ohne und nur mit Arbeitern (Nr. 301).

## v1.0.3 – Vorlage für das nächste Spiel, nur Vorlage und Doku (30.12.2026)

**Plan:** Nr. 439. Was in jedem Spiel gleich bleibt, soll man nicht noch einmal programmieren müssen.

**Was**
- **[`vorlage/`](../../vorlage/vorlage-anleitung.md):** ein kleines, lauffähiges Beispiel mit Eingabe, Tönen, Menü, zwei Sprachen, Speichern, Tests und Paket für itch.io. Dazu Arbeitsregeln, Startfragen, Bauplan und Erfahrungen. `werkzeuge/neues-spiel.mjs` darin legt daraus ein neues Spiel an.
- **Besser als hier:** Spieler als Liste, fester Takt, wiederholbarer Zufall, Befehle statt direkter Änderungen, und Tests gegen Kreise, falsche Verbindungen und zu große Dateien.
- **[`architektur.md`](../architektur.md):** wie dieses Spiel gebaut ist, was knirscht und wie es besser ginge. Tobias hat die Datei zum Lernen bekommen.
- Am Spiel ändert sich nichts, auf itch.io muss nichts Neues hoch.

**Geprüft:** 311 Regel-Tests und ein Durchlauf im Browser. In der Vorlage 23 Tests, dazu ein Durchlauf im Browser mit Maus, Tastatur und Stift. Ein neu angelegtes Spiel besteht seine Tests ebenfalls. Absichtlich eingebaute Fehler haben die neuen Bauplan-Tests gefunden. Die automatische Prüfung auf GitHub ist noch nicht ausprobiert, sie wirkt erst im neuen Repo.

## v1.0.2 – Wie „zu zweit spielen“ ginge, nur Doku (29.12.2026)

**Was:** Der erste Tester wünscht sich, zu zweit zu spielen. Was itch.io dafür bietet (nichts), wie es trotzdem kostenlos ginge und was es im Spiel kostet, steht als Vorschlag in `SPIEL.md` unter „Wie es weitergeht“. Tobias strebt es jetzt nicht an: Das Projekt endet für ihn mit der ersten Version, erweitert wird nur bei großer Resonanz (Nr. 437). Am Spiel ändert sich nichts, auf itch.io muss nichts Neues hoch.

**Nachgesehen:** die Hilfeseiten von PeerJS und Cloudflare, dazu im Code, wo Figur und Hand vorkommen. Ausprobiert ist die Verbindung noch nicht.

**Geprüft:** 311 Regel-Tests, ein kurzer Durchlauf im Browser und einer im Rahmen wie auf itch.io.

## v1.0.1 – Das Spiel ist öffentlich, nur Doku (28.12.2026)

**Was:** Tobias hat v1.0.0 auf itch.io hochgeladen und auf „Public“ gestellt. Die Suche dort findet es noch nicht. Warum, und was man tun kann, steht jetzt in der [Anleitung](../itch/anleitung.md), Schritt 5. Am Spiel ändert sich nichts, auf itch.io muss nichts Neues hoch.

**Nachgesehen:** die Hilfeseite von itch.io zur [Suche](https://itch.io/docs/creators/getting-indexed).

**Geprüft:** 311 Regel-Tests, ein kurzer Durchlauf im Browser.

## v1.0.0 – Launch (28.12.2026)

**Plan:** Nr. 395, der fertige Turm als erste runde Fassung.

**Was**
- **„Tohbsn“** steht als Macher im Abspann und im Menü unter „Mitwirkende, Musik und Lizenzen“.
- **Doku:** Das Repo bleibt öffentlich, die Anleitung für itch.io ist deshalb kürzer.

**Geprüft:** 311 Regel-Tests, 42 Durchläufe im Browser. An den Spielregeln und am Spielstand hat sich seit v0.65.1 nichts geändert, angefangene Spiele laufen weiter. `film.cjs` und `musik.cjs` prüfen, dass das Pseudonym im Abspann und im Menü steht.

## v0.66.0 – Kurzes Ende (28.12.2026)

**Plan:** Nr. 431 und 434. Claude hatte 42 Sekunden mit weniger Sätzen vorgeschlagen, Tobias wollte es noch kürzer und ganz ohne Text.

**Was** ([sechs Bilder daraus](entwuerfe/v0.66.0-ende.jpg))
- **17 statt 76 Sekunden:** Fahne und Sonne 8, London 2,7, Pisa 3,2, New York 3,1, dann der Abspann.
- **Keine Worte,** auch keine Ortsnamen. Big Ben, den schiefen Turm und die Freiheitsstatue erkennt man auch so.
- **Weg sind** die Alpen mit der Ziege Berta, die Schlange mit Nummer 74 und die Fahrt an den 72 Namen vorbei. Die 73 steht nach dem Ende trotzdem mit Kreide am Turm, jetzt zum Selberfinden.
- **Musik:** „Clair de Lune“ läuft durch, der Can-Can kommt nur noch beim Streik.
- **In Pisa** funkelt es jetzt im freien Himmel neben dem Turm, vorher ging es vor der hellen Domwand unter.

**Geprüft:** 311 Regel-Tests und alle Browser-Tests, zusammen mit v1.0.0. `film.cjs` prüft neu, dass im Ende kein Text steht, `musik.test.js`, dass die Musik zwischendurch nicht neu anfängt. Alle Szenen als Bild angesehen.

## v0.65.1 – Clair de Lune (28.12.2026)

**Plan:** Nr. 403 und 419, das letzte fehlende Stück. Wikimedia hat Claude den Download jedes Mal abgelehnt, deshalb hat Tobias die Datei besorgt.

**Was**
- **An der Spitze** läuft jetzt „Clair de Lune“, im Wechsel mit Satie. „Aquarium“ bleibt für die Aussicht ab der zweiten Etage.
- **Wenn die Fahne steigt,** kommt ein Ausschnitt mit dem großen Anstieg (Nr. 430).
- **Abspann und Menü** nennen das Stück mit Lizenz.

**Gemessen:** Das Original beginnt mit −34 LUFS, fast unhörbar, und ist an der lautesten Stelle knapp 20 dB lauter. Leise und laute Stellen liegen jetzt näher beieinander (Umfang 8,7 statt 15,9, wie bei Satie), im Ganzen sind es −20 LUFS wie bei allen anderen. Das Paket hat 175 Dateien mit 15 MB, gepackt 12 MB.

**Technik:** `datei` bei einem Moment in `src/daten/musik.js` spielt nur einen Ausschnitt. Er ist eine eigene Datei, weil man in einer MP3 nicht überall sicher vorspulen kann.

**Dazu:** Rückmeldung zu v0.61.0 bis v0.65.0 festgehalten, Plan für ein kürzeres Ende, siehe Ausblick.

**Geprüft:** 311 Regel-Tests, 42 Durchläufe im Browser. Die Datei ist laut Prüfsumme genau das Original von Wikimedia, die Lizenz dort noch einmal nachgelesen. `musik.cjs` hört jetzt auch an der Spitze und bei der Fahne hin. Anhören kann Claude das Stück nicht.

## v0.65.0 – Paket für itch.io (28.12.2026)

**Plan:** Nr. 407 bis 411. Es fehlte alles rund um die Seite selbst.

**Was** ([Titelbild](../itch/titelbild.png))
- **ZIP-Datei** auf Knopfdruck, mit Prüfung, dass sie nichts verrät.
- **Titelbild, fünf Bilder, Text der Seite** auf Englisch und Deutsch und eine **Anleitung** Schritt für Schritt.
- **„Im Vollbild spielen“** auf dem Startbild, aber nur, wenn das Spiel wie auf itch.io in einem Rahmen läuft.

**Geprüft:** 310 Regel-Tests, 42 Durchläufe im Browser. Neu sind `paket.test.js` (ZIP lässt sich auspacken, nichts fehlt, nichts verrät etwas) und `rahmen.cjs` (das ausgepackte Paket in einem Rahmen auf einer fremden Seite: Maus gefangen, Vollbild, Spielstand bleibt nach dem Neuladen, läuft auch ohne Speicher). Die Regeln von itch.io am 28.12. noch einmal nachgelesen. Auf itch.io selbst konnte Claude nichts ausprobieren.

## v0.64.0 – Name und Englisch (28.12.2026)

**Plan:** Nr. 404 und 406. Auf itch.io lesen die meisten Englisch, und „Eiffelturm“ ist als Marke heikel.

**Was** ([sechs Bilder auf Englisch](entwuerfe/v0.64.0-englisch.jpg))
- **Neuer Name:** „Build a French Tower“ auf dem Startbild und im Browser-Tab. „Eiffelturm“ kommt im Spiel nirgends mehr vor.
- **Englisch:** alle rund 1.200 Texte, auch die Schilder auf der Baustelle, die Filme und die Easter Eggs. Dazu Zahlen, Prozent und Datum so, wie man sie dort schreibt.
- **Umschalten** auf dem Startbild und im Menü unter „Sprache“.

**Geprüft:** 308 Regel-Tests, 40 Durchläufe im Browser. Neu sind `sprache.test.js` (jeder Text ist übersetzt, Platzhalter stimmen, nirgends „Eiffelturm“) und `englisch.cjs` (jedes Fenster und jede Ware öffnen und nach deutschen Wörtern suchen, Sprache wechseln, Spielstand bleibt). Bilder von Startbild, Ständen, Menü, Filmen und Fernrohren auf Englisch angesehen.

## v0.63.0 – Fernrohre und Easter Eggs (28.12.2026)

**Plan:** Nr. 336, 342, 396 und 405. Von der zweiten Etage sah man bisher nur die Stadt.

**Was** ([alle zehn Funde](entwuerfe/v0.63.0-fernrohre.jpg), Achtung, verrät alles)
- **Vier Fernrohre** am Geländer der zweiten Etage, eins je Seite. Näher heran geht es mit W, dem Mausrad oder dem Knopf.
- **Zehn Dinge zum Entdecken,** jedes mit kurzer Erklärung. Das Spiel zählt mit, auch im Menü.
- Wessen zweite Etage schon steht, der bekommt beim Laden einen Hinweis.

**Geprüft:** 303 Regel-Tests, 38 Durchläufe im Browser. Neu sind `fernrohr.test.js` (jeder Fund lässt sich mit seinem Fernrohr anpeilen, der Spielstand merkt ihn sich) und `fernrohr.cjs` (hingehen, hindurchschauen, alle zehn finden, mit Maus, Mausrad und Tasten). Alle zehn Szenen als Bild angesehen, nichts verdeckt sie. Der Stift-Test ist einmal gestolpert, weil er einen Knopf antippte, der gerade noch rutschte. Er wartet jetzt darauf. Jahreszahlen und Namen in den Erklärungen nachgelesen.

## v0.62.0 – Musik (28.12.2026)

**Plan:** Nr. 403. Bisher gab es nur Geräusche.

**Was**
- **Sechs Stücke:** Satie leise beim Bauen, Aquarium mit Blick über Paris und an der Spitze, Can-Can beim Streik, Akkordeon am Anfang und im Abspann.
- **Offen:** Das siebte Stück, „Clair de Lune“ für die Spitze und die Fahne, fehlt. Wikimedia hat den Download am 28.12. trotz Pausen jedes Mal abgelehnt. Es wird nachgereicht (Nr. 419).
- **Lange Pausen** beim Bauen, alles wird weich geblendet.
- **Menü:** eigener Regler „Musik“, der alte heißt jetzt „Geräusche“. Dazu „Mitwirkende, Musik und Lizenzen“ zum Aufklappen.

**Technik:** siehe Ausblick. MP3 statt OGG, weil ältere Safari-Fassungen sonst nichts abspielen. Alle Stücke haben jetzt −20 LUFS.

**Geprüft:** 299 Regel-Tests, 37 Durchläufe im Browser. Neu ist `musik.cjs`: Oben am Turm und beim Streik läuft wirklich das richtige Stück, der Regler wirkt, und im Menü stehen sechs Lizenzen. Alle Lizenzen auf den Seiten der Quellen nachgelesen. Anhören kann Claude die Stücke nicht, geprüft sind nur Lautstärke und Länge.

## v0.61.0 – Anfang und Ende (28.12.2026)

**Plan:** Nr. 397 bis 401, der erste Schritt auf dem Weg bis zum Launch. Das OK lag vor (Nr. 412).

**Was** ([neun Bilder daraus](entwuerfe/v0.61.0-anfang-und-ende.jpg))
- **Anfang:** 33 Sekunden bei jedem neuen Spiel. Flug über Paris, die falsche Schlange, „Du bist Nummer 73“, der Erzhaufen.
- **Ende:** 76 Sekunden nach dem letzten Träger, dann der Abspann. Der Turm blitzt in der Sonne, das sieht man in London, in den Alpen, in Pisa und in New York, und alle landen in derselben falschen Schlange.
- **72 Namen** in Gold außen unter der ersten Etage, die 73 mit Kreide erst nach dem Ende.
- **Abspann** mit Spielzeit, Trägern, Stürzen, Arbeitern samt Namen und dem Dank.
- **Messingschild** „Ascenseur Angelo Scagliotti“ unten am Aufzug.
- **Menü:** Anfang und Ende noch einmal ansehen.
- **Alte Spielstände:** Steht der Turm schon, kommt das Ende einmal beim Weiterspielen.

**Technik:** siehe Ausblick. Neue Fassung 31 mit `stuerze`, `stuerzeAb` und `ende`. Der Himmel ist jetzt eine eigene Gruppe, damit er auch über den vier Orten steht. Das goldene Band am Turm rechnet der Stoff der Träger aus (`TURMBLITZ` in `stoffe.js`).

**Gemessen:** Die Orte haben 21.000 bis 81.000 Dreiecke, die Bilder in Paris höchstens 593.000, also weniger als die Messlatte. Die Namen kosten rund 270 Dreiecke je Seite.

**Aufgefallen und behoben:** Zuerst schnitten die schwarzen Balken Turmspitzen ab, und die Untertitel lagen über den Leuten. Das Funkeln am Turm sah aus wie Bildrauschen, jetzt sind es 260 einzelne Sterne. Die Namen hingen im Schatten hinter Streben, jetzt hängen sie außen am Rand.

**Geprüft:** 294 Regel-Tests, 36 Durchläufe im Browser. Neu ist `film.cjs`: Er sieht sich beide Filme ganz an, überspringt sie, prüft die Zahlen im Abspann und dass danach alles wieder da ist. Rund 40 Bilder angesehen.

## v0.60.3 – Plan bis zum Launch, nur Doku (28.12.2026)

**Was:** Fünf Fragerunden mit Tobias („Grill Me“) zum Weg bis zum Launch. Ergebnis sind die Entscheidungen Nr. 394 bis 412, der Plan oben im Ausblick und der Abschnitt „Geplant bis zum Launch“ in `SPIEL.md`. Am Spiel ändert sich nichts.

**Nachgesehen:** Geschichte des Turms, Lizenzen der Musik, ob der Name schon vergeben ist (kurze Suche auf itch.io und Steam), die Marke „EIFFEL TOWER“ und die Regeln für GitHub Pages. Quellen stehen in `SPIEL.md`.

**Geprüft:** 288 Regel-Tests, ein kurzer Durchlauf im Browser.

## v0.60.2 – Fehlermeldung vor dem Fahnenmast (28.12.2026)

**Gemeldet von Tobias:** Nach dem Laden stand da „Da ist etwas schiefgegangen“ mit dem Text „zeilen is not iterable“.

**Ursache:** Beim Laden prüft das Spiel, ob der Stand aus einer älteren Fassung kommt, in der dort Schluss war, und sagt dann „Am Turm geht es weiter!“. In der Liste dafür fehlte der letzte Schritt. War alles gebaut außer dem Fahnenmast, hielt es jeden Stand für alt und suchte einen Text, den es nicht gibt. Der Spielstand selbst war nie beschädigt.

**Behoben:** Der Schritt steht jetzt in der Liste (`SEIT` in `src/regeln/speichern.js`).

**Dazu:** der Plan bis zum Launch, siehe Ausblick.

**Geprüft:** 288 Regel-Tests, 34 Durchläufe im Browser. Neu lädt ein Regel-Test an jedem Übergang am Turm einen heutigen und einen alten Stand, und `spitze.cjs` speichert und lädt direkt vor dem Fahnenmast. Beide schlugen vor der Korrektur mit genau dieser Meldung fehl.

## v0.60.1 – Sprungglocke ab Stufe 7 (28.12.2026)

**Gemeldet von Tobias:** Ab etwa Stufe 7 fing die Übung nach jedem Sprung von vorn an, und jeder Treffer brachte nur 4 XP.

**Ursache:** Während man springt, sucht das Spiel die Glocke nur in einer Höhe von 1,5 Einheiten um die Figur. Ab Sprungkraft 7 springt man 1,7 hoch. Mitten im Sprung galt man als weggegangen, und die Serie war weg.

**Behoben:** Wer an der Glocke abspringt, bleibt dran, egal wie hoch (`nah()` und `gemeint()` in `src/main.js`). Die Serie wächst wieder bis 9 XP je Treffer.

**Dazu:** `SPIEL.md` erklärt unter „Veröffentlichung“ jetzt, wie itch.io funktioniert.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `geraete.cjs` springt neu auf Stufe 7 und 9 je dreimal und prüft Serie und XP. Ohne die Korrektur schlägt der Test fehl.

## v0.60.0 – Figuren (28.12.2026)

**Plan:** Nr. 390 und 391, der letzte Teil des runden Grafikupdates. Händler, Polizist und eigene Figur waren Kenney-Modelle, die Arbeiter aus Kästen gebaut. Für Tobias sah das nach „Pixel-Game“ aus.

**Was** ([vorher und nachher](entwuerfe/v0.60.0-figuren.jpg))
- **Ein Stil für alle:** klein, rundlich, großer Kopf mit Augen, Nase und Augenbrauen.
- **Arbeiter:** Hosenträger, Halstuch, Handschuhe, Bart oder Zöpfe. Die Helmfarben sind geblieben.
- **Händler** mit Glatze, rotem Bart und Lederschürze, **Ingenieurin** mit Dutt und Brille, **Werber** mit Zylinder, **Polizist** mit Képi, die **eigene Figur** mit Schiebermütze.
- **Handschuhe:** glatte Finger mit Knöcheln, der Ärmel wirft Falten.

**Technik:** neu ist `src/welt3d/leute.js` mit Körperteilen, Kleidung und allen Bewegungen (vorher teils in `arbeiter.js`, teils aus den Kenney-Dateien). `baueMensch()` baut eine einzelne Person, `baueTruppe()` in `arbeiter.js` viele auf einmal. Arbeiter werden bis 4 Einheiten weit fein gezeichnet, höchstens acht auf einmal, alle anderen einfacher. Händler und Polizist sind ab 11 Einheiten einfacher. Fünf Kenney-Modelle sind aus `assets/` heraus, das Spiel lädt nur noch Zaun und Holzstapel.

**Gemessen:** Die fünf Szenen der Messlatte haben 508.000, 316.000, 665.000, 694.000 und 697.000 Dreiecke. Zuerst waren es bis zu 719.000, deshalb werden Leute in der Ferne und der eigene Schatten einfacher gezeichnet.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `grafik.cjs` prüft neu, dass sich alle Leute bauen und bewegen lassen, klein geblieben und nicht zu aufwendig sind. Zwölf Bilder angesehen: Stände, Ausbildung, Streik mit Polizist, Leute auf der Hand, Hantel, Turm und Startbild.

## v0.59.0 – Häuser (28.12.2026)

**Plan:** Nr. 390, der dritte Teil des runden Grafikupdates. Bisher hatten alle Häuser dieselbe glatte Wand mit drei Fenstern.

**Was** ([vorher und nachher](entwuerfe/v0.59.0-haeuser.jpg))
- **Vier Häuser im Wechsel:** mit Café, Bäckerei („Boulangerie“), Buchladen („Librairie“) oder einem Tor mit Bogen.
- **Echte Tiefe** links und rechts der Baustelle: Fensterläden mit Lamellen, Balkone mit geschmiedeten Gittern, Simse, gestreifte Markisen, Dachgauben, Brandmauern und Schornsteine mit Töpfen.
- **Am anderen Ufer und in der Stadt** sind dieselben Fassaden gemalt. Von oben sieht man in jedem Dach Gauben.

**Technik:** neu ist `src/welt3d/haeuser.js`. `PLAN` beschreibt die vier Häuser, danach werden sowohl das Bild gemalt als auch die Teile gebaut. Das Bild gibt es zweimal: mit gemalten Läden und Balkonen für die Stadt und ohne für die gebauten Häuser. Die Stadt braucht dafür kein Dreieck mehr als vorher, weil die Gauben im Bild des Dachs stecken.

**Gemessen:** Zuerst lagen zwei Szenen über der Grenze. Deshalb stehen ab 14 Einheiten Höhe auch links und rechts die einfacheren Häuser. Jetzt haben die fünf Szenen der Messlatte 499.000, 308.000, 656.000, 688.000 und 685.000 Dreiecke. Ein Haus mit allem hat höchstens 1.524.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `paris.cjs` prüft neu, dass die Häuserreihen stehen und nicht zu teuer werden. Neun Blickwinkel angesehen, vom Gehsteig bis über die Dächer.

## v0.58.0 – Wolken und Rauch (28.12.2026)

**Plan:** Nr. 390, der zweite Teil des runden Grafikupdates. Wolken und Rauch waren eckige Brocken ohne Licht und Schatten.

**Was** ([vorher und nachher](entwuerfe/v0.58.0-wolken.jpg))
- **Wolken:** weiche Haufen mit mehreren Kuppen, zur Sonne hin hell, unten flach und bläulich. Weit hinten liegt eine Bank halb im Dunst. Sie ziehen langsam und spiegeln sich in der Seine.
- **Schleier:** ganz oben feine, langgezogene Streifen.
- **Rauch, Dampf und Staub** sind weich, wachsen und lösen sich auf. Schmilzt der Ofen, ist der Rauch dunkler. Staub hat jetzt die Farbe von Sand.
- **Behoben:** Von ganz oben blitzten an der Seine einzelne schwarze Bildpunkte mit weißem Schein auf. Den Fehler gab es schon in v0.56.0.

**Technik:** neu ist `src/welt3d/wolken.js`. Wolken und Rauch bestehen aus runden Tupfern, die immer zur Kamera schauen. Jeder wird wie eine Kugel beleuchtet, ein kleines Rauschbild franst den Rand aus. Die Schleier gehören zum Himmel in `umgebung.js`. Die schwarzen Punkte kamen aus `kippe()` in `stoffe.js`: Ist eine Fläche kleiner als ein Bildpunkt, wurde durch null geteilt. Zur Sicherheit lässt `leuchten.js` kaputte Bildpunkte nicht mehr strahlen.

**Gemessen:** Die fünf Szenen der Messlatte haben 466.000, 289.000, 659.000, 690.000 und 689.000 Dreiecke.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. „Umbau“ zeichnet nebenher und hat dafür jetzt mehr Zeit, sonst scheiterte es ohne Grafikkarte an der Zeitgrenze. `grafik.cjs` prüft neu, dass der Himmel nicht einfarbig ist, die Wolken ziehen und Rauch aufsteigt. Neun Blickwinkel angesehen, von der Baustelle, zur Sonne und von der Spitze.

## v0.57.0 – Alle Bäume aus Blättern (28.12.2026)

**Plan:** Nr. 390, der erste Teil des runden Grafikupdates. Ohne „Dichtes Laub und Gras“, also am Tablet von Anfang an, standen noch die eckigen Kenney-Bäume da.

**Was** ([vorher und nachher](entwuerfe/v0.57.0-baeume.jpg))
- **Eckige Bäume weg:** Ohne den Haken stehen dieselben Bäume da, nur einfacher und ohne Gras.
- **Dicht davor** sieht man keine Riesenblätter und keine Striche mehr.
- **Sprenkel in manchen Kronen** sind weg. Sie kamen vom Übergang zwischen den beiden Schattenkarten.

**Technik:** `pflanzen.js` kennt jetzt drei Genauigkeiten: fein bis 24 Einheiten, mittel auf der Wiese, grob in der Stadt. Im Kern der Krone zeigt jede Fläche ein eigenes Stück vom Blätterteppich, so groß wie die Blätter auf den Karten. Karten, die man genau von der Seite sieht, werden durchsichtig. Eine Pflanze liegt immer ganz auf einer der beiden Schattenkarten (`EINE_KARTE` in `schatten.js`). Fünf Kenney-Modelle sind aus `assets/` heraus.

**Gemessen:** Die fünf Szenen der Messlatte haben 465.000, 288.000, 656.000, 689.000 und 687.000 Dreiecke.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. „Umbau“ lief zuerst in eine Zeitgrenze, weil nebenher Bilder gerechnet wurden, allein lief er durch. `grafik.cjs` prüft neu, dass auch die einfachen Bäume im Wind schwanken und ohne den Haken deutlich weniger gezeichnet wird. Acht Blickwinkel angesehen, mit und ohne weiche Schatten.

## v0.56.2 – Kostenloses Browserspiel statt Steam, nur Doku (28.12.2026)

**Was:** Das Spiel kommt nicht mehr auf Steam, sondern kostenlos auf Seiten wie itch.io (Nr. 388). Was itch.io verlangt, steht jetzt in `SPIEL.md` unter „Veröffentlichung“. Electron entfällt, die weltweite Bestenliste ist wieder offen (Nr. 389). Das OK für v0.57.0 bis v0.60.0 ist festgehalten.

**Geprüft:** Anleitung von itch.io gelesen und mit dem Repo verglichen, unser Spiel passt schon hinein. 287 Regel-Tests.

## v0.56.1 – Plan für das runde Grafikupdate, nur Doku (28.12.2026)

**Was:** Rückmeldung zum Grafik-Block festgehalten und der Plan für v0.57.0 bis v0.60.0 (siehe Ausblick). Am Spiel ändert sich nichts.

**Angesehen:** zehn Bilder vom jetzigen Stand, vom Boden, von oben, an den Ständen, an der Ausbildung und dicht an Bäumen und Häusern. Dabei fiel auf, dass am Tablet anfangs noch die eckigen Bäume stehen.

**Geprüft:** 287 Regel-Tests.

## v0.56.0 – Spiegelung in der Seine (27.12.2026)

**Plan:** Nr. 385, der letzte Teil des Grafik-Blocks. Vorher spiegelte sich im Wasser nur ein gerechneter Himmel.

**Was** ([vorher und nachher](entwuerfe/v0.56.0-spiegelung.jpg))
- **Das andere Ufer** spiegelt sich: Bäume, Trocadéro-Palast, Brücken, Freiheitsstatue, Lastkähne und Wolken. Die Wellen verzerren das Bild.
- **Der Turm selbst** ist nur dann im Wasser zu sehen, wenn man vom anderen Ufer aus schaut (Nr. 387). Dort kommt man im Spiel bisher nicht hin. Für das Ende mit seinen Kamerafahrten ist es schon da.
- **Glitzern** auf der sonnenfernen Seite etwas schwächer, dort sah es stellenweise nach Schaum aus.
- **Menü:** neuer Haken „Spiegelung in der Seine“, am Tablet anfangs aus.

**Technik:** neu ist `src/welt3d/spiegel.js`. Die Welt wird noch einmal von unter dem Wasser aus gezeichnet, halb so groß. Weggelassen wird, was sich nicht spiegeln kann: alles auf unserer Seite des Flusses und die Häuser weiter hinten. Ist die Seine nicht im Blick, wird nichts gezeichnet, auch nicht vom Boden aus, denn dort verdeckt sie die Ufermauer.

**Gemessen:** rund 40.000 Dreiecke mehr, wenn man auf die Seine schaut. Die fünf Szenen der Messlatte haben 458.000, 279.000, 643.000, 686.000 und 678.000.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `grafik.cjs` prüft neu, dass sich im Wasser etwas ändert und am Himmel darüber nicht, und dass es am Boden nichts kostet. Acht Blickwinkel angesehen. Dabei fiel auf: Erst fehlte die Spiegelung ganz, weil Fluss und Becken sich dasselbe Programm teilten. Das ist behoben.

## v0.55.0 – Sonne und Lichtstrahlen (27.12.2026)

**Plan:** Nr. 381 und 383, der vierte Teil des Grafik-Blocks. Vorgeschlagen waren schwache Strahlen, nur beim Blick zur Sonne. Dabei zeigte sich: Am Himmel gab es gar keine Sonne.

**Was** ([vorher und nachher](entwuerfe/v0.55.0-lichtstrahlen.jpg))
- **Sonne:** Sie steht jetzt am Himmel, dort, wo das Licht schon immer herkam.
- **Lichtstrahlen:** Zur Sonne hin leuchtet der Dunst golden, im Schatten des Gerüsts bleibt er dunkel. Lücken im Holz werfen sichtbare Strahlen, auch vor den fernen Häusern liegt ein leichter Schimmer.
- **Von der Sonne weg** ändert sich fast nichts, es bleibt ein klarer Tag.
- **Menü:** neuer Haken „Lichtstrahlen in der Luft“. Er ist grau, wenn die weichen Schatten oder das Leuchten aus sind, denn beides wird dafür gebraucht. Am Tablet ist er anfangs aus.

**Technik:** neu ist `src/welt3d/strahlen.js`. Vom Auge aus geht es in 30 Schritten bis zu dem, was man sieht, und jedes Mal sagt eine der beiden Schattenkarten, ob die Sonne dort hinkommt. Gerechnet wird in halber Größe und dann weichgezeichnet, aber nicht über Kanten hinweg. Dazu kommen Strahlen von der Sonne selbst, wenn sie im Bild ist. Der Himmel wird nur dunkler, nie heller. Die Hände kommen erst danach ins Bild.

**Gemessen** ohne Grafikkarte: Ein Bild dauert mit Lichtstrahlen ein Drittel länger bis fast doppelt so lang, je nach Blick. Mit Grafikkarte ist es nicht gemessen. Ruckelt es, ist das nach den weichen Schatten der nächste Haken zum Ausschalten.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `grafik.cjs` prüft neu, dass sich das Bild zur Sonne hin deutlich ändert, von ihr weg kaum, und ohne weiche Schatten oder Leuchten gar nicht. Acht Blickwinkel angesehen, vier stark vergrößert.

## v0.54.0 – Bäume und Gras aus Blättern (27.12.2026)

**Plan:** Nr. 381, 383 und 384, der dritte Teil des Grafik-Blocks. Bisher waren alle Bäume eckige Klötze.

**Was** ([vorher und nachher](entwuerfe/v0.54.0-baeume.jpg))
- **Bäume:** Platanen, Linden und Kastanien mit Stamm, Ästen, Rinde und einer Krone aus vielen Blätterbüscheln. Jeder hat ein etwas anderes Grün. Auch in der Stadt und am Marsfeld.
- **Sonne in den Blättern:** Steht sie hinter einem Baum, leuchten die Blätter hellgrün.
- **Gras und Büsche:** Um die Baustelle wächst eine Wiese mit rund 5.600 Büscheln.
- **Wind:** Alles schwankt leicht, in Böen.
- **Menü:** neuer Haken „Dichtes Laub und Gras“. Ohne ihn stehen die alten Bäume da, an denselben Stellen. Am Tablet ist er anfangs aus.

**Technik:** neu ist `src/welt3d/pflanzen.js`. Die Krone besteht aus einem dunklen Kern und 150 Karten mit gemalten Blättern, beleuchtet wird sie als Ganzes. Das Bild dafür malt das Spiel beim Start. `gruenzeug()` merkt sich, was wo wächst, einmal einfach und einmal aus Blättern, und baut beides erst bei Bedarf. In Kacheln von 16 Einheiten: Bis 24 Einheiten weit sind Bäume fein, dahinter grob mit 26 Karten. Gras ist ab 35 Einheiten weg.

**Gemessen:** Die fünf Szenen der Messlatte haben 458.000, 104.000, 602.000, 686.000 und 681.000 Dreiecke. Die höchste liegt damit wie bisher unter 690.000.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `grafik.cjs` prüft neu, dass die Bäume im Wind schwanken, die alten nicht, und dass sich beides umschalten lässt. Zwölf Blickwinkel angesehen, vier davon stark vergrößert. Dabei fiel auf: Die Blätter waren zu grell und hatten aus der Ferne dunkle Haare am Rand. Beides ist behoben.

## v0.53.0 – Weiche Schatten (27.12.2026)

**Plan:** Nr. 381 und 383, der zweite Teil des Grafik-Blocks. Bisher waren alle Schatten gleich scharf, und es gab sie nur rund um die Figur. Von oben hatten weder Turm noch Stadt welche.

**Was** ([vorher und nachher](entwuerfe/v0.53.0-schatten.jpg))
- **Weicher Rand:** dicht am Gegenstand scharf, weiter weg immer breiter, wie bei der echten Sonne, nur etwas kräftiger.
- **Der ganze Turm** wirft seinen Schatten über den Bauplatz, die Seine und die Häuser dahinter. Er wächst mit.
- **Bäume und Häuser** ringsum werfen jetzt auch Schatten. Von oben wirkt Paris dadurch viel plastischer.
- **Menü:** neuer Haken „Weiche Schatten, auch vom ganzen Turm“, dazu die Knöpfe „Alles an“ und „Alles aus“ für die ganze Grafik. Am Tablet sind die weichen Schatten anfangs aus.

**Technik:** neu ist `src/welt3d/schatten.js`. Es gibt zwei Schattenkarten: eine feine um die Figur (jetzt 4.096 statt 2.048 Punkte) und eine weite mit 248 × 208 Einheiten. In der weiten ist nur, was stehen bleibt. Sie wird nur neu gezeichnet, wenn etwas dazukommt, höchstens alle 2,5 Sekunden. Was darauf Schatten wirft, hat `castShadow` oder `userData.wirftWeit`. Für die Weichheit wird der Teil von three.js ersetzt, den `BasicShadowMap` benutzt. Wer ein Material mit eigenem `onBeforeCompile` baut, ruft darin `mitSchatten()` auf. Vier Bildpunkte teilen sich ihre Proben, sonst krisselt der Rand.

**Gemessen** ohne Grafikkarte: Die fünf Szenen der Messlatte haben gleich viele Dreiecke wie vorher. Ein Bild dauert mit weichen Schatten etwa das 1,5- bis 2-Fache, denn jeder Bildpunkt sieht in der Karte bis zu 44-mal nach statt 5-mal. Eine Grafikkarte macht das viel schneller, gemessen ist es dort nicht.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. `grafik.cjs` prüft neu, dass der lange Schatten des Turms da ist und dass sich weich und hart beliebig umschalten lassen. `steuerung.cjs` prüft die neuen Knöpfe im Menü. 13 Blickwinkel neben die alten gelegt, vier davon stark vergrößert. Dabei fiel auf: Beim ersten Bild nach dem Laden lagen ferne Bauwerke in der weiten Karte noch in der Mitte der Welt und warfen dort Schatten. Das ist behoben und hat einen eigenen Test.

## v0.52.0 – Bewegtes Wasser (27.12.2026)

**Plan:** Nr. 381 und 383, der erste Teil des Grafik-Blocks. Bisher war die Seine eine glatte blaue Fläche.

**Was** ([vorher und nachher](entwuerfe/v0.52.0-wasser.jpg))
- **Seine:** Vier Lagen kleiner Wellen treiben verschieden schnell flussabwärts. Flach von der Seite spiegelt sich der Himmel, von oben schaut man in die dunkle Tiefe. Zum Ufer hin wird es heller, und an der Mauer schwappt ein schmaler Saum.
- **Glitzern:** Einzelne Wellen blitzen in der Sonne kurz auf, auch von ganz oben. Im Schatten des Turms nicht.
- **Becken und Teiche:** Auch am Trocadéro und auf dem Marsfeld bewegt sich das Wasser jetzt.
- **Lastkähne** schaukeln.

**Technik:** neu ist `src/welt3d/wasser.js`. Die Grafikkarte rechnet alles aus, es gibt keine Bilddateien. Wellen, die kleiner sind als ein Bildpunkt, fallen weg, sonst würde es in der Ferne flimmern. Mit „Feine Oberflächen“ aus bleiben nur die beiden großen Lagen, deshalb braucht es keinen eigenen Schalter. Vom Turm aus schaut man von der Sonne weg und sähe in echt kein Glitzern. Hier gibt es dafür ein zweites, schwächeres auf der anderen Seite.

**Gemessen** ohne Grafikkarte: je Bild gleich schnell wie vorher, die Dreiecke bleiben gleich.

**Geprüft:** 287 Regel-Tests, 34 Durchläufe im Browser. Neu ist `tests/browser/grafik.cjs`: Die Seine verändert sich von Bild zu Bild, die Mauer daneben nicht, mit und ohne „Feine Oberflächen“. Acht Blickwinkel vom Ufer bis zur Spitze angesehen. Dabei fiel auf: Flach von der Seite schien der Boden durchs Wasser. Das ist behoben.

## v0.51.0 – An der Spitze weiß man, wie es weitergeht (27.12.2026)

**Plan:** Nr. 386. Tobias stand auf der dritten Etage und wartete auf die Hebebühne. Die wird dort mit Absicht abgebaut, und man baut selbst weiter. Gesagt hat das nur eine Meldung, die nach ein paar Sekunden weg war.

**Was**
- **Schilder am Trog:** „Träger für die Spitze“, links, rechts und hinten am Wasserrad.
- **Links oben** steht bis zum Schluss „Du baust selbst“ und wie viele Stücke noch fehlen. Von der dritten Etage aus sind es 70.
- **Weiße Stellen** pulsieren jetzt auch, wenn man nichts trägt. Bisher waren sie dann kaum zu sehen.
- **Der Hinweis** oben heißt „Du baust selbst: Nimm Träger am Wasserrad“.
- An den Regeln und am Spielstand ändert sich nichts.

**Nachgestellt:** Monteure bauen die dritte Etage fertig, während die Figur auf der Hebebühne, auf dem Rundgang, am Boden oder auf der ersten Etage steht, mit leeren und mit vollen Händen. Nach 196 Sekunden wird die Bühne überall richtig abgebaut, und der Weg geht weiter.

**Geprüft:** 287 Regel-Tests, 33 Durchläufe im Browser. `spitze.cjs` prüft jetzt auch die neue Zeile links oben. Vier Bilder an der Spitze angesehen.

## v0.50.0 – Mehr Nachschub oben (27.12.2026)

**Plan:** zwei Wünsche von Tobias, gleich umgesetzt (Nr. 376 bis 380). Am Schaft kamen zu wenige Träger an: Das Wasserrad hob anfangs 30 in der Minute, und jeder Handgriff kostete 5.

**Was**
- **Wasserrad:** An jedem Haken hängen bis zu 5 Träger statt einem. Das sind bis zu 150 in der Minute, ausgebaut 300 und 600, statt 30, 60 und 120. Es gilt sofort, auch für gekaufte Ausbauten.
- **Schaft und Spitze:** Ein Träger reicht für ein ganzes Stück aus 5 Teilen, für einen selbst wie für die Monteure. Statt 6.630 Trägern braucht man oben noch 1.326. Stärke 5 ist nicht mehr nötig.
- **Geld:** Ein Träger bringt so viel wie überall, also 1, 2 oder 30 je Stück. Die Prämien bleiben.
- **Ältere Spielstände** machen gleich weiter. Trug ein Monteur gerade 5 Träger, liegen sie wieder in seiner Station.

**Gemessen:** Vier einfache Monteure mit vollen Stationen brauchen für den Schaft weiter 39 Minuten, denn der Weg ist derselbe. Sie verbrauchen dabei gut 30 Träger je Minute statt gut 150.

**Technik:** `RAD.buendel` in `src/daten/aufzug.js`. In `aufzug.kette` steht weiter jeder Träger einzeln, die am selben Haken sind gleich weit. `setzeStueck()` in `src/regeln/turmbau.js` nimmt eine Güte statt fünf, `brauchtTraeger()` und `holMehr()` sind weg. Keine neue Fassung des Spielstands.

**Geprüft:** 287 Regel-Tests, 33 Durchläufe im Browser. Neu geprüft: fünf an jedem Haken, halb volle Haken, ein voller Trog oben, ein Träger je Stück mit allen drei Farben, und ein alter Stand mit einem Monteur, der fünf trägt. Bilder vom Rad mit braunen, blanken, goldenen und gemischten Bündeln angesehen.

## v0.49.0 – Blick über Paris (27.12.2026)

**Plan:** Nr. 338, 341, 348, 350 und 351, [Entwurf](entwuerfe/plan-blick-ueber-paris.jpg). Paris entsteht, während Tobias Schaft und Spitze baut. Bisher sah man von oben hinter drei Häuserreihen nur eine grüne Scheibe, und die Wolken hingen tiefer als die Spitze.

**Was** ([Bilder](entwuerfe/v0.49.0-blick-ueber-paris.jpg))
- **Häusermeer** bis zum Horizont, mit Vierteln, Höfen, Boulevards und Bäumen, in der Ferne im Dunst.
- **Drei Wahrzeichen:** hinten der Trocadéro-Palast mit Garten, rechts Sacré-Cœur als Baustelle, links die Freiheitsstatue auf ihrer Insel.
- **Marsfeld** vorn, dazu eine Brücke genau hinter dem Turm und Straßen rund um die Wiese.
- **Weiter als im Entwurf:** Der entstand für die zweite Etage. Weil man jetzt mehr als doppelt so hoch kommt, reicht die Stadt fast doppelt so weit, und je höher man steht, desto weiter sieht man.
- **Wolken** hängen höher und weiter weg.
- Am Spielstand ändert sich nichts.

**Gemessen:** hinter dem Wasserrad 688.000 Dreiecke, die alte Messlatte war 654.000. Rechenzeit je Bild ohne Grafikkarte, abwechselnd mit v0.48.0 gemessen: dort und am Boden etwa gleich, beim freien Blick von der zweiten Etage 145 statt 113 Millisekunden. Das ist immer noch weniger als an den schweren Stellen. Am Tablet ist es nicht geprüft.

**Technik:** neu sind `src/welt3d/paris.js` und `src/welt3d/wahrzeichen.js`, die Skizze [`skizze-paris.mjs`](entwuerfe/skizze-paris.mjs) war die Vorlage. Himmel 800 weit, Kamera bis 1.000. `UFER` steht jetzt in `src/daten/baustelle.js`. Keine neue Fassung des Spielstands.

**Geprüft:** 287 Regel-Tests, 33 Durchläufe im Browser, neu ist `tests/browser/paris.cjs`: Kein Haus und kein Baum steht auf der Baustelle, in der Seine oder in den Gärten, und beim Hinaufsteigen in halben Metern springt der Dunst nirgends. Acht neue Bilder (`paris-…`) und weitere mit freier Kamera angesehen. Dabei fiel auf: Eine Brückenrampe ragte durch den Bauzaun, in der Seine lagen Sandstreifen, und die Wasserbecken am Trocadéro versanken im Rasen. Alles ist behoben.

## v0.48.0 – Die Spitze (27.12.2026)

**Plan:** Nr. 354, 356 und 357, [Zeichnung](entwuerfe/v0.47.0-plan-schaft-und-spitze.jpg). Die Spitze entstand gleich nach dem Schaft, damit Tobias ohne Pause weiterbauen kann.

**Was** ([Bilder](entwuerfe/v0.48.0-spitze.jpg))
- **630 Träger mehr, der Turm ist vollständig:** dritte Etage, Kuppel, Laterne und Fahnenmast, 126 Stücke zu fünft.
- **Die Hebebühne wird abgebaut,** sobald die dritte Etage steht. Stationen ins Lager, ihre Träger in den Trog, Bänder als Geld zurück, Monteure auf die Bank.
- **Treppe ohne Zaun:** zwei Galerien und eine Leiter, jedes Stockwerk kommt mit dem Abschnitt darunter.
- **Aufzug:** Taste 4 führt jetzt zur dritten Etage.
- **Zum Schluss** steigt die Fahne auf, und links oben steht der ganze Turm mit 18.038 Trägern.
- **Ältere Spielstände** machen gleich weiter.

**Gemessen:** Höchstens 450.000 Dreiecke, beim Blick von ganz oben nach unten.

**Technik:** `spitze()` und `fahnenmast()` in `src/daten/turm.js`, dafür ist das Werkzeug für Fünferstücke aus `schaft()` herausgelöst (`werkstatt`). Ein Vergleich zeigt, dass dabei kein einziger der 17.408 Träger verrutscht ist. Fassung 30.

**Geprüft:** 287 Regel-Tests (8 neue in `tests/spitze.test.js`), 32 Durchläufe im Browser, neu ist `tests/browser/spitze.cjs`. Zehn neue Bilder (`spitze-…`) angesehen. Dazu 133 zufällige Lagen an der Spitze, je eine halbe Minute lang. Ein Test folgt nur dem Hinweis, vom Aufzug unten bis zum letzten Träger, einer geht jede Treppe von jedem Stockwerk zu jedem anderen, langsam und mit vollem Tempo. Dabei fiel auf: Auf den oberen Galerien stieß man an unsichtbare Wände des Aufzugs, und an der letzten Leiter wurde man im Vorbeigehen hinaufgezogen. Beides ist behoben.

## v0.47.1 – Monteure unten am Steg (27.12.2026)

**Fehlerkorrektur,** gleich nach der Veröffentlichung von v0.47.0 beim Nachprüfen gefunden.

- **Absturz behoben:** Stieg die Hebebühne in den Schaft und ein Monteur hatte seine Station noch unten an einem Steg oder am Boden, blieb das Spiel stehen. Er wartet dort jetzt, und die anderen übernehmen seine Ecke. Seine Karte und eine Meldung sagen, dass die Station auf die Hebebühne muss.
- **Schneller:** Der Pfeil brauchte auf der Hebebühne im Schaft 4,4 Millisekunden je Bild, jetzt 0,13. Feste Wege bleiben gemerkt.

**Geprüft:** 279 Regel-Tests (einer neu), dazu 62 zufällige Lagen im Schaft mit Figur, Stationen und Monteuren überall, jede eine halbe Minute lang. Der Durchlauf `schaft.cjs` im Browser noch einmal.

## v0.47.0 – Der Schaft (27.12.2026)

**Plan:** Nr. 351 bis 357, [Zeichnung](entwuerfe/v0.47.0-plan-schaft-und-spitze.jpg). Nach der zweiten Etage gab es nichts mehr zu bauen, Tobias will den Turm zu Ende bringen. Der Blick über Paris rückt dafür nach hinten. Offen war, wie die Hebebühne im schmaler werdenden Schaft fährt: Ihre Arme sind 4 Einheiten breit, der Schaft unten 10 und oben 3. Mitten hindurch passt sie also nicht, eine Ebene darüber immer.

**Was** ([Bilder](entwuerfe/v0.47.0-schaft.jpg))
- **6.000 Träger mehr,** 1.500 je Ecke, in 22 Ebenen bis auf 275 Meter Höhe.
- **Stücke aus 5 Trägern:** ein Handgriff, dafür braucht man Stärke 5. Monteure tragen immer ein ganzes.
- **Hebebühne, Aufzug und Wasserrad** wachsen mit, darunter hängt ein **Rundgang** um den Turm. Beides nimmt mit, wer darauf steht.
- **Leitern** fangen einen, wenn man ungefähr auf sie zuläuft, überall im Spiel. Unter einer Leiter kann man nicht mehr stecken bleiben.
- **Hinaufspringen** geht neben den Leitern, dort hängt kein Seil.
- **Ältere Spielstände** machen gleich weiter, eine Meldung sagt es. Ist der Schaft fertig, sagt das Spiel deutlich, dass die Spitze mit der nächsten Version kommt.

**Gemessen:** Vier einfache Monteure mit immer vollen Stationen brauchen 39 Minuten, die erste Ebene 156 Sekunden, die vorletzte 87. Ein Träger braucht mit dem langsamsten Wasserrad knapp drei Minuten bis ganz nach oben. Dreiecke auf Bühne und Rundgang höchstens 475.000, vom Boden aus auf den ganzen Turm 444.000, die alte Messlatte von 654.000 bleibt die höchste.

**Technik:** `schaft()` in `src/daten/turm.js` baut die Stücke, `setzeStueck()` in `src/regeln/turmbau.js` setzt fünf Träger auf einmal ein. `machtPlatz()` gilt jetzt für jede Ebene ab der zweiten Etage, `offenBis()` erlaubt nur das Stück gleich unter der Bühne. `leiternAuf()` und `rundgang()` stehen in `src/regeln/aufzug.js`, `zurLeiter()` in `src/regeln/klettern.js`. In 3D sehen alle Bühnen ab Ebene 17 gleich aus, Seile, Leitern und Rundgang werden je Ebene neu gebaut und das alte weggeworfen. Fassung 29.

**Geprüft:** 278 Regel-Tests (13 neue in `tests/schaft.test.js`), 31 Durchläufe im Browser, neu ist `tests/browser/schaft.cjs`. Zwölf neue Bilder (`schaft-…`) angesehen. Ein Test lässt vier Monteure den ganzen Schaft bauen und prüft, dass überall Holz unter ihren Füßen ist, einer folgt nur dem Pfeil, einer geht jede Leiter an jeder Ecke hinauf und hinunter, auch schräg daneben. Dabei fiel auf: Mit dem allerletzten Stück wäre das Spiel abgestürzt, sobald ein Monteur zurückgeht, und man konnte hinter einer Leiter stecken bleiben. Beides ist behoben. Die Tests zur zweiten Etage nahmen an, dass dort Schluss ist, sie sind angepasst.

## v0.46.0 – Zweite Etage (27.12.2026)

**Plan:** Nr. 334, 335, 339, 340, mit zwei Entwürfen, [von vorn](entwuerfe/v0.46.0-plan-zweite-etage.jpg) und [von der Seite und von oben](entwuerfe/v0.46.0-plan-seite-und-oben.jpg). Auf Ebene 16 lag die Hebebühne genau über der Baustelle, man hätte die Träger unter ihren Bohlen nicht gesehen.

**Was** ([Bilder](entwuerfe/v0.46.0-zweite-etage.jpg))
- **Die Hebebühne macht Platz:** Stehen alle vier Pfeiler, fährt sie eine Ebene höher, mit allem, was darauf steht.
- **102 Träger je Pfeiler** in zwei Feldern, gebaut wie die erste Etage. Der Boden wächst mit, am Ende liegt er überall.
- **Vier Leitern** von der Bühne hinunter, auch für die Monteure.
- **Aufzug:** hält auch an der fertigen Etage. 1 Boden, 2 erste Etage, 3 zweite Etage, 4 Hebebühne.
- **Ältere Spielstände** machen gleich weiter, eine Meldung sagt es.

**Gemessen** (volle Stationen auf der Bühne, je zwei vorn und hinten): vier ausgelernte Monteure brauchen 9,7 Minuten (Standard), 8,5 (Premium) oder 6,5 (Mythisch), vier Anfänger 16. Höchste Zahl an Dreiecken 653.000, auf der Bühne mit Blick nach hinten, nicht mehr als vorher auf der ersten Etage.

**Technik:** `etage(E)` in `src/daten/turm.js` baut beide Etagen, Maße in `ETAGE` und `ETAGE_ZWEI`. `etagenboden(p, etage)` in `src/daten/geruest.js` legt beide Böden. `machtPlatz(s)` in `src/regeln/turmbau.js` sperrt den Schritt, solange die Bühne im Weg liegt. Seile mit `ohneBuehne` hängen erst, wenn sie weg ist (`src/regeln/klettern.js`). `obenHerum()` in `src/regeln/einsetzen.js` kennt beide Etagen. Fassung 28.

**Geprüft:** 265 Regel-Tests (11 neue in `tests/zweite.test.js`), 30 Durchläufe im Browser, neu ist `tests/browser/zweite.cjs`. Sechs neue Bilder (`zweite-…`) angesehen. Ein Test geht jeden Weg der Monteure über die Leitern ab und prüft, dass überall Holz darunter ist, ein anderer folgt nur dem Pfeil und baut die Etage damit fertig. Dabei fiel auf: Von der Bühne aus zu einem anderen Pfeiler stürzte die Wegsuche ab, weil sie die Leitern nicht kannte, das ist behoben. Auf den Bildern war am Boden in den Pfeilern eine Fuge offen, dort sitzt jetzt auf beiden Etagen eine Leiste.

## v0.45.0 – Glück und Glanzstücke (26.12.2026)

**Plan:** Nr. 296 und 325 bis 329. Tobias hat viel Geld, und die Fabrik soll am Ende des Turms noch einmal deutlich mehr einbringen.

**Was**
- **Glück:** eigene Seite im Techbaum mit sechs Stufen von 1 bis 100 %, zusammen 30.000 Geld, sobald man eine Poliermaschine hat.
- **Glanzstücke:** Beim Polieren wird ein Träger mit dieser Wahrscheinlichkeit golden und bringt beim Einsetzen 30 Geld, auch wenn ein Monteur es tut. Man sieht das Gold überall und am Turm.
- **Funkeln und Klingeln** nur bei 1 und 5 %. Das erste Glanzstück bekommt eine Meldung.
- **Meldung** für alle, die schon eine Poliermaschine haben.

**Technik:** `src/regeln/sorten.js` kennt drei Güten (0 normal, 1 poliert, 2 Glanzstück). Einzelne Träger tragen `guete`, Stapel zählen `poliert` und `glanz`, auf der Kette steht die Güte in `aufzug.blank`. Ältere Stände mit `poliert: true` werden umgerechnet. Gewürfelt wird in `poliere()` (`src/regeln/werke.js`). `FUNKELT_BIS` und `GELD.glanz` stehen in `src/daten/werte.js`. Glanzstücke spiegeln Himmel, Boden und Sonne ohne Bilddatei: `SPIEGELT` in `src/welt3d/stoffe.js`, die Farben `GUETE` und `STOFF_GUETE` in `src/welt3d/formen.js`. Fassung 27.

**Geprüft:** 254 Regel-Tests (3 neue: die sechs Käufe, der Zufall je Stufe mit 20.000 Trägern, die Fabrik mit 100 %; die Tests zum Polieren rechnen jetzt mit drei Güten), 29 Durchläufe im Browser, neu ist `tests/browser/glueck.cjs`. Fünf neue Bilder (`gold-…`, `glueck-seite`) angesehen. Dabei fiel auf: Am Turm und im Lager war das Gold zuerst grün, weil die Spiegelung dort nicht ankam, und danach zu blass. Beides ist behoben. An der Zahl der Dreiecke ändert sich nichts.

## v0.44.0 – Blanker Stahl am Turm (26.12.2026)

**Plan:** Nr. 327. Der einheitlich braune Turm (Nr. 313) nahm den Anreiz, polierte Träger einzusetzen. Dazu drei Farbvarianten als [Vergleichsbild](entwuerfe/v0.44.0-plan-glanz.jpg), Tobias nahm Stahl und Gold (Nr. 328).

**Was**
- **Am Turm:** Ein polierter Träger bleibt blanker Stahl, egal ob man ihn selbst einsetzt oder ein Monteur.
- **Was schon saß, bleibt braun** (Nr. 330). Wer schon eine Poliermaschine hat, bekommt dazu beim ersten Laden eine Meldung.

**Technik:** `s.guete` ist ein Text mit einer Ziffer je Teil (0 normal, 1 poliert), `merkeGuete`, `gueteVon` und `lesGuete` in `src/regeln/sorten.js`. Der Spielstand wächst dadurch um höchstens 11.000 Zeichen. In `src/welt3d/turm.js` hat jede Scheibe von Anfang an eine Farbe je Teil, sonst müsste die Grafikkarte zwischen Scheiben mit und ohne Farbe umschalten. Zusätzliche Dreiecke kostet es keine. Fassung 26.

**Geprüft:** 251 Regel-Tests (1 neuer: jedes Teil, von Hand und vom Monteur, auch nach dem Laden und mit Unsinn im Spielstand), 28 Durchläufe im Browser. Der Polieren-Lauf zählt jetzt die blanken Teile am Turm, vor und nach dem Neuladen. Drei neue Bilder (`glanz-buehne`, `glanz-etage`, `glanz-fuss`) angesehen. Der Arbeiter-Lauf scheiterte manchmal: Ein zufälliger Neuer hieß genauso wie der aus dem Test. Der hat jetzt einen Namen, den es im Spiel nicht gibt.

## v0.43.0 – Mehr Training (26.12.2026)

**Plan:** Nr. 316, mit den Antworten von Tobias (Nr. 322 und 323).

**Was**
- **Stärke bis 16:** 16 Blöcke oder Träger auf einmal. In den Händen werden viele Blöcke kleiner und das Bündel auf der Schulter dichter, damit man noch etwas sieht.
- **Tempo bis 10** (72 % schneller als am Anfang) und **Sprungkraft bis 10** (2,4 hoch). Damit springt man von der Hebebühne auf den nächsten Steg. Das Gerüst der Sprungglocke ist höher geworden.
- **Hantel:** bis zu 12 XP je Treffer in einer langen Serie, dafür läuft der Zeiger immer schneller.
- **Kopf anstoßen:** Durch einen Steg über sich springt man nicht hindurch, über Maschinen am Boden auch nicht.
- **Meldung** für alle, die schon ausgelernt hatten.

**Gemessen** (Hantel, Stufe 8 bis 16): 5 Minuten, wenn jeder Versuch sitzt. Mit einer Streuung von 20, 25, 30 und 40 Millisekunden beim Drücken 10, 12, 16 und 20 Minuten. Bis Stufe 8 dauert es etwa so lange wie vorher.

**Technik:** Werte in `TRAINING`, `HANTEL` und `SPRUNG` (`src/daten/werte.js`), `zeigerTempo()` in `src/regeln/training.js`, `bisDecke()` in `src/regeln/klettern.js`. `VIEL` in `src/welt3d/haende.js` richtet sich nach der höchsten Stärke. Fassung 25.

**Geprüft:** 250 Regel-Tests (3 neue: Sprung von der Bühne auf den nächsten Steg, Springen zwischen den Maschinen, Meldung bei alten Ständen), 28 Durchläufe im Browser, Bilder angesehen. Der Schacht-Test springt jetzt mit der höchsten Sprungkraft, auch von Stegen ein und zwei Ebenen darüber: Hinein fällt niemand. Der Polieren-Test scheiterte zuerst, weil er die alte Fassungsnummer fest eingetragen hatte. Der Test-Spieler hört beim Laufband bei Tempo 5 auf, sonst liefe seine Zeit beim Training ab.

## v0.42.0 – Monteure und Hebebühne (26.12.2026)

**Plan:** Nr. 314 und 315, mit den Antworten von Tobias (Nr. 317 bis 319). Bisher baute ein Monteur an dem Pfeiler, in dessen Viertel seine Station stand. Die Grenze lief durch die Mitte der Bühne, deshalb landeten oft zwei am selben Pfeiler.

**Was**
- **Eigener Pfeiler:** Auf der Hebebühne nimmt sich jeder Monteur den nächsten Pfeiler, an dem noch keiner baut. Auf seiner Karte steht, welcher es ist.
- **Höchstens vier Monteure.** Hat man vier, meldet sich keiner mehr.
- **Hebebühne auf jeder Ebene** von 10 bis 16, sobald alle vier Pfeiler dort einen Steg haben.
- **Leitern** stellt die Bühne selbst auf, wo der nächste Steg schon steht. Steigt sie, ist die alte weg.
- **Ebene 13:** Die Treppe vorn kommt durch die Bühne, dort ist jetzt eine Öffnung mit Geländer. Bei den Öffnungen auf 10 und 14 lief ein Balken quer darunter durch, auch das ist behoben.

**Gemessen** (vier einfache Monteure, volle Stationen, von Ebene 10 bis zur zweiten Etage): je zwei Stationen vorn und hinten 92 statt 111 Minuten, alle vier vorn 150 statt 244.

**Technik:** `verteile()` in `src/regeln/monteur.js` vergibt `a.pfeiler`, das wird mitgespeichert. `buehne()` in `src/daten/aufzug.js` kann Öffnungen links und rechts (`arm: 'x'`) und vorn und hinten (`arm: 'z'`). Die Treppe auf Ebene 13 ist dafür schmaler (`TREPPE_DURCH`). `leiterAuf()` in `src/regeln/aufzug.js` sagt, ob eine Leiter gerade steht. `genugDavon()` und `besetzung()` in `src/regeln/arbeiter.js` kennen die Grenze von vier.

**Geprüft:** 247 Regel-Tests (6 neue in `tests/verteilung.test.js`, einer mehr zu den Leitern), 28 Durchläufe im Browser, Bilder angesehen. Ein Test stellt die vier Stationen auf vier verschiedene Arten hin, auch alle auf dieselbe Seite: Es bauen immer alle vier Pfeiler mit. Ein anderer fährt jeden Schritt der Bühne mit und prüft, dass niemand hinunterfällt. Dabei fiel auf, dass man ganz am Rand beim Schritt von Ebene 14 auf 15 abgerutscht wäre, das ist behoben.

## v0.41.0 – Poliermaschine (26.12.2026)

**Plan:** Nr. 296, mit den Antworten von Tobias (Nr. 310 bis 312).

**Was**
- **Poliermaschine** beim Händler für Werkzeuge: 1.000 Geld, eine je Walzwerk, ab dem Automatisieren. Sie sitzt gleich am Walzwerk, man stellt nichts hin.
- **2 Geld statt 1** für jeden polierten Träger, erst beim Einsetzen, auch wenn ein Monteur es tut.
- **Man sieht es:** Polierte Träger sind blanker Stahl, auf Bändern, in Stationen, am Kran, am Wasserrad, bei Monteuren und auf der eigenen Schulter.
- **Meldung:** Wer schon automatisiert, erfährt beim ersten Laden davon.

**Technik:** `src/regeln/sorten.js` nimmt heraus und legt dazu, das Beste zuerst. Neben `traeger` oder `menge` steht `poliert`, wenn es welche gibt. Einzelne Träger auf Bändern tragen `poliert: true`, die auf der Kette stehen in `aufzug.blank`. `s.polierer` zählt die Maschinen, `poliertSelbst` in `werke.js` verteilt sie. Farbe und Glanz: `BLANK` und `zeigeBlank` in `src/welt3d/formen.js`. Fassung 24.

**Geprüft:** 240 Regel-Tests (7 neue in `tests/polieren.test.js`), 28 Durchläufe im Browser, neu ist `tests/browser/polieren.cjs`. Ein Test zählt eine Minute lang alle Träger auf Bändern, Kette, in Stationen, bei Monteuren und in der Hand, auch nach dem Laden, Verkaufen und Aufheben: Es geht keiner verloren, und keiner verliert seine Politur. Bilder angesehen. Ein Zufallstest brauchte eine Ausnahme mehr: Der Test-Bot kann den Hinweis „Leg eine Gießrinne“ nicht befolgen, das ging auch vorher nicht.

## v0.40.0 – Zeitungsanzeigen (26.12.2026)

**Plan:** Nr. 295. Tobias hat viel Geld und wartet auf gute Arbeiter, die bisher reine Glückssache waren.

**Was**
- **Zeitungsanzeige** (1.500) und **Ganze Titelseite** (4.000) im Techbaum auf der Seite „Arbeiter“. Von 100 Leuten sind dann 7 und 14 mythisch statt 3, auch Super und Premium kommen öfter.
- **Neue Leute sofort:** ein Knopf beim dritten Händler, 50 Geld. Steht jemand Mythisches da, fragt er erst nach.
- **So oft meldet sich wer:** Darunter stehen jetzt die Anteile. Vorher musste man raten.
- **Preise ab 1.000** haben überall einen Punkt, so wie das eigene Geld.

**Technik:** `SELTEN.chance` in `src/daten/arbeiter.js` ist eine Liste, eine Zahl je Anzeige. Welche gilt, sagt `koennen(s).anzeige`.

**Geprüft:** 233 Regel-Tests (2 neue in `tests/arbeiter.test.js`), 27 Durchläufe im Browser. Der Arbeiter-Test wechselt das Angebot mit Maus und Stift, auch wenn jemand Mythisches dasteht. Bilder von Techbaum und Angebot angesehen.

## v0.39.0 – Hebebühne ohne Umwege (26.12.2026)

**Plan:** Nr. 297 und 304. Seile zur Turmmitte weg, und der Abschnitt über der ersten Etage soll schneller gehen, für Tobias und für die Monteure.

**Was**
- **Keine Seile mehr zur Turmmitte,** ab Ebene 9 an allen vier Pfeilern, auch an den Treppen dort. Außen bleiben sie.
- **Leitern:** an jedem Pfeiler an der Ecke zur Mitte von Ebene 10 auf 11 und von 14 auf 15. Man läuft einfach dagegen und steigt hinauf. Alle Treppen bleiben.
- **Monteure auf der Bühne** gehen geradeaus und nehmen die Leitern. Jeder, auch der Pfeil, wählt jetzt zwischen Treppe und Leiter den kürzeren Weg.
- **Vor den Leitern** lässt sich keine Sammelstation hinstellen. Was schon dort steht, bleibt.

**Unterwegs gefunden:** Die Seile zwischen Steg und Hebebühne hielten schon seit v0.35.0 niemanden mehr auf, waren aber weiter zu sehen. Deshalb wirkte es dort wie eingezäunt.

**Warum Leitern statt gedrehter Treppen:** Beides war im Versuch fast gleich schnell (rund 10 Sekunden je Träger statt 13,4). Gedrehte Treppen ragen aber auf die Baufläche der Bühne, wo schon Stationen stehen können. Als die Leitern die Treppen ganz ersetzten, wurden die Wege für Monteure an Stationen außen am Steg länger. Deshalb gibt es beides.

**Gemessen:** Vier einfache Monteure mit vollen Stationen auf der Bühne brauchen von Ebene 10 bis zur zweiten Etage 111 statt 152 Minuten. Wege von den Stegen aus sind genau so lang wie vorher.

**Technik:** `leiter` neben `treppe` in `src/daten/geruest.js`. `wegAmPfeiler` in `src/regeln/einsetzen.js` sucht den kürzesten Weg über mehrere Möglichkeiten je Ebene, `laufweg` geht genau diesen. `umgehe` zog nach `src/regeln/bewegung.js` um und findet jetzt auch um große Hindernisse über zwei Ecken herum.

**Geprüft:** 231 Regel-Tests (5 neue in `tests/leiter.test.js`), 27 Durchläufe im Browser. Geprüft ist: jede Leiter hinauf und hinunter, von der Bühne und vom Steg aus, bei jedem Tempo und auch bei nur 15 Bildern je Sekunde. Unter jedem Schritt der Monteure ist Holz. Kein Platz zum Aufhängen am Steg ist verloren gegangen. Der Aufzug-Test im Browser klettert eine Leiter hinauf und springt wieder hinunter. Der Test zum Mitnehmen musste angepasst werden: Die Monteure waren plötzlich so schnell, dass sie währenddessen Geld verdienten.

## v0.38.0 – Leuchten und satte Farben (26.12.2026)

**Plan:** kleiner Grafikschritt aus Nr. 288. Tobias hat aus drei Vergleichsbildern gewählt: zwischen dezent (1) und kräftig (2), bei etwa 1,65.

**Was**
- **Glühendes strahlt** über seinen Rand hinaus: Flammen, flüssiges Eisen, frische Blöcke, die volle Kelle und Funken.
- **Helles läuft weich aus,** statt hart bei Weiß abzuschneiden. Farben sind etwas satter, Schatten kühler, die Sonne wärmer, der Bildrand eine Spur dunkler.
- **Abschaltbar** im Menü: „Leuchten und satte Farben“. Ausgeschaltet sieht es aus wie vorher und kostet nichts.

**Technik:** `src/welt3d/leuchten.js`. Welt und Hände kommen in ein Zwischenbild mit hellen Reserven (HalfFloat, 4-fach geglättet). Was heller als 1,12 ist, wird Stufe für Stufe halb so groß gerechnet und beim Vergrößern aufaddiert. Die Zahl der Stufen hängt von der Bildhöhe ab, der Schein ist also überall gleich breit. Der `UnrealBloomPass` aus three.js war nur Vorlage, die eigene Fassung braucht weniger Schritte. Auch die Kurve ist eine eigene: Neutral aus three.js macht flüssiges Eisen rosa, ACES bleicht den Sand aus. Sie rechnet je Farbkanal, dadurch wird Glühendes gelb. Glut und Flammen sind mit dem Leuchten bis zu 2,6-mal so hell (`stelleGlut` in `stoffe.js`). Aus three.js kam nur `Pass.js` in `vendor/` dazu.

**Geprüft:** 226 Regel-Tests, 27 Durchläufe im Browser. Der Menü-Test schaltet das Leuchten aus und an, ändert dazwischen die Bildgröße und vergleicht die Helligkeit des Bildes. Die neue Fassung lag Bild für Bild neben dem Versuch, nach dem Tobias gewählt hat. Zehn Szenen angesehen, von der Kelle bis zur Hebebühne. Nicht gemessen: wie flüssig es am Tablet läuft, hier gibt es keine Grafikkarte.

## v0.37.1 – Runde 2 beantwortet, Plan für v0.38.0 bis v0.42.0 (nur Doku, 26.12.2026)

**Was:** Antworten aus der zweiten Fragerunde, der Plan in kleinen Versionen, das Ergebnis des Grafikversuchs und die nachgerechneten Wege der Monteure. Am Spiel ändert sich nichts.

**Geprüft:** Regel-Tests grün. Vergleichsbilder in drei Fassungen angesehen.

## v0.37.0 – Spielstand mitnehmen (26.12.2026)

**Plan:** Wunsch von Tobias: Der Stand vom Tablet soll am PC weitergehen. Dazu die kleine Anzeige zur Hebebühne aus Nr. 282.

**Was**
- **Neues Fenster „Mitnehmen oder laden“** im Menü und auf dem Startbild. „Verschicken“ öffnet das Teilen-Menü des Tablets, „Als Datei speichern“ geht überall.
- **Laden mit Vergleich:** Träger, Geld und Spielzeit beider Stände nebeneinander, mit Warnung, wenn man hier schon länger gespielt hat. Fremde, zu alte und zu neue Dateien erkennt das Spiel.
- **Sicherung:** Der ersetzte Stand bleibt liegen und lässt sich zurückholen.
- **Startbild:** zeigt kurz, wie weit man ist.
- **Hebebühne:** Oben links steht, wie viele Pfeiler bereit sind, bis zu welcher Ebene und welche fehlen. Beim Kauf des Aufzugs steht es auch in der Meldung.

**Technik:** `alsDatei` und `liesDatei` in `src/regeln/speichern.js`, das Fenster in `src/oberflaeche/mitnehmen.js`, die Sicherung in `ablage.js`. Nach dem Laden lädt sich die Seite neu, damit alles so anfängt wie immer. Namen von Arbeitern verlieren beim Laden Zeichen, die in einer fremden Datei Schaden anrichten könnten. `buehneWartet` in `src/regeln/aufzug.js`.

**Geprüft:** 226 Regel-Tests (3 neue in `tests/mitnehmen.test.js`), 27 Durchläufe im Browser. Neu ist `tests/browser/mitnehmen.cjs` mit zwei getrennten Browsern, einer als Tablet, einer als PC: verschicken, als Datei speichern, falsche Datei, laden, weiterspielen, Warnung, Sicherung zurückholen, voller Speicher. Das Teilen-Menü ist dort nachgebaut, am echten Tablet muss Tobias es ausprobieren. Bilder angesehen: Fehlten alle vier Pfeiler, ragte der Text zur Hebebühne aus dem Kasten, das prüft jetzt ein Test.

## v0.36.1 – Aufzug bestätigt, Vorbereitung für das nächste Turmstück (26.12.2026, nur Doku)

**Anlass:** Tobias hat Aufzug und Hebebühne gespielt. Beides funktioniert und gefällt. Weiter geht es in einem neuen Chat.

**Festgehalten:** Nr. 281 bis 283, die genauen Trägerzahlen für die Hebebühne in `SPIEL.md` und oben im Ausblick sieben Fragen mit Vorschlägen für das nächste Turmstück. Am Spiel selbst hat sich nichts geändert.

## v0.36.0 – Wasserrad für die Träger (26.12.2026)

**Plan:** zweiter von zwei Schritten zum Aufzug, OK von Tobias (Nr. 265): ein Wasserrad, das laufend Träger zur Hebebühne hebt, dazu Förderbänder und Zwischenstationen auf der ersten Etage und auf der Bühne ([Zeichnung](entwuerfe/v0.34.0-plan-aufzug.jpg)).

**Was**
- **Wasserrad** hinter der Kabine: zwei Räder, eine endlose Kette mit Haken und je ein Trog unten und oben. Es ist im Aufzug dabei und hebt 30 Träger je Minute. Im Techbaum gibt es „Größeres Zahnrad“ (60 je Minute, 500 Geld) und „Stahlkette“ (120 je Minute, 1.000 Geld).
- **Förderbänder auf der ersten Etage und auf der Hebebühne**, gezogen wie am Boden. Sie fangen direkt an einer Sammelstation oder am Wasserrad an, ohne Greifarm. Mehrere Bänder bekommen gleich viel.
- **Sammelstationen auf der Hebebühne:** frei hinstellen und drehen, dort, wo die Bühne auf jeder Höhe breit genug ist. Diese Fläche leuchtet beim Bauen.
- **Alles fährt mit**, wenn die Bühne steigt. Vorher wartet sie höchstens 30 Sekunden auf ihre Monteure.
- **Monteure** arbeiten von der Bühne aus am nächsten Pfeiler.
- **Hinweise, Pfeile und Schilder** führen auch oben Schritt für Schritt.
- **Alte Spielstände** laufen weiter. Wer den Aufzug schon hat, bekommt eine Meldung zum Wasserrad (Fassung 23).

**Technik:** Neu sind `src/regeln/oben.js` (Bauen auf Etage und Bühne), `src/regeln/rad.js` (Kette und Tröge) und `src/welt3d/wasserrad.js`. Bandstücke kennen jetzt ihren Boden (siehe Ausblick), gezeichnet wird je Boden eine eigene Gruppe. Stationen auf der Bühne haben `boden: 'buehne'` und bekommen ihre Höhe von ihr.

**Geprüft:** 223 Regel-Tests (18 neue in `tests/rad.test.js`), 26 Durchläufe im Browser, neu `tests/browser/rad.cjs`: Band auf der Etage mit der Taste, Station auf der Bühne mit der Maus, Band dorthin mit dem Stift, Träger nehmen, mitfahren, Band aufheben, laden und alter Spielstand. Bilder angesehen (`rad-…` in `bilder.cjs`), dabei fiel ein fehlendes Symbol im Techbaum auf, jetzt prüft das ein Test. Dreiecke: höchstens 654.000 statt bisher 648.000, mit allen Bändern, Stationen und Monteuren.

## v0.35.0 – Aufzug mit Kabine und Hebebühne (26.12.2026)

**Plan:** erster von zwei Schritten zum Aufzug, OK von Tobias (Nr. 265): Boden in der Mitte der ersten Etage, eigene Kabine, Hebebühne zwischen den vier Pfeilern. Das Wasserrad für die Träger folgt mit v0.36.0.

**Was**
- **Boden in der Mitte:** Steht die erste Etage ganz, schließt sich das Loch kostenlos. Nur der Schacht bleibt frei, mit einem Seil rundherum. Man geht quer über die Etage von jedem Pfeiler zu jedem anderen.
- **Bauplan Aufzug** (500) im Techbaum auf der Seite „Baustelle“, **Aufzug** (1.000) beim Händler für Werkzeuge. Beides gibt es, sobald die erste Etage ganz steht. Mit dem Bauplan ist der Platz am Boden markiert, rot, wenn dort noch etwas steht. Weggeräumt wird nichts von selbst.
- **Kabine** mit drei Haltestellen, bedienbar mit 1, 2 und 3, über die Knöpfe an der Wand (E, Mausklick, Stift) und über die Leiste unten im Bild. Sie kommt von selbst, wenn man vor der Tür steht.
- **Hebebühne** auf Ebene 10, 12, 14 und 16. Sie steigt, sobald alle vier Pfeiler so weit sind, und nimmt mit, wer darauf steht.
- **Pfeil und Hinweis** kennen den Weg durch die Mitte und sagen in der Kabine, welche Taste die richtige ist.
- **Flüssiger:** Was der Boden der ersten Etage verdeckt, wird gröber gezeichnet.
- **Alte Spielstände** laufen weiter. Steht die Etage schon, weist eine Meldung auf den Bauplan hin (Fassung 22).

**Technik:** Kabine, Bühne, Türen und Seile sind für das Klettern Stege, die sich bewegen (`aufzugTeile` in `src/regeln/aufzug.js`, eingebunden in `holz()`). Der Boden der Mitte ist ein eigenes Stück (`MITTENBODEN`), die inneren Seile der Etage haben `bisAlle`. Seile, an denen die Bühne anliegt, haben `mitte`.

**Geprüft:** 205 Regel-Tests (10 neue für Kabine, Bühne, Türen, Rand und Speichern), 25 Durchläufe im Browser, neu `tests/browser/aufzug.cjs`: Kauf mit belegtem und freiem Platz, hineingehen, Fahrt mit Taste, Maus und Stift, steigende Bühne, Laden in der Kabine und alter Spielstand. Bilder angesehen. Dreiecke: höchstens 648.000 statt bisher 625.000. Ohne das gröbere Zeichnen wären es 736.000 gewesen.

## v0.34.0 – Im Akkord (26.12.2026)

**Plan:** Wunsch von Tobias, vor dem Aufzug eingeschoben: Für 500 Geld hält man die Taste, statt jeden Träger einzeln anzuklicken. Das schont die Tastatur am Tablet.

**Was**
- **Neues Upgrade „Im Akkord“** im Techbaum auf der Seite „Baustelle“, eigene Spalte „Einsetzen“, 500 Geld, ab dem ersten fertigen Pfeiler. Halten setzt 5 Träger je Sekunde ein, mit E, Maustaste und Stift. Man kann dabei laufen und sich umsehen.
- Ein kurzer Druck setzt weiter genau einen Träger ein. Auch nach dem Nehmen an einer Sammelstation wartet das Halten 0,35 Sekunden, damit keiner aus Versehen am Turm landet.
- **Behoben:** Das Feld mit dem Geld oben links zog sich auf breiten Bildschirmen so hoch wie die Pfeilerliste daneben.

**Technik:** `reihe` an einer Aktion in `spiel.js`, der Wert heißt `akkord` (`werte.js`).

**Geprüft:** 195 Regel-Tests, 24 Durchläufe im Browser, neu `tests/browser/akkord.cjs` mit Tastatur, Maus und Stift. Bilder angesehen.

## v0.33.2 – Plan für den Aufzug (26.12.2026, nur Doku)

**Anlass:** vierte Runde zum Aufzug. Tobias hat am Kran noch einmal nachgesehen, die Höhe passt, ein höherer Mast ist nicht nötig. Die erste Etage ist bei Tobias fertig.

**Festgehalten:** Nr. 255 bis 261, der Plan für v0.34.0 und v0.35.0 und eine Zeichnung aus den echten Maßen des Spiels. Auf dem Bild von Tobias fiel auf, dass sich das Geldfeld zu weit nach unten zieht. Das wird mit v0.34.0 behoben.

## v0.33.1 – Rückmeldung zum Kran, dritte Runde zum Aufzug (26.12.2026, nur Doku)

**Anlass:** Tobias musste eine Zwischenstation von der obersten Ebene eine tiefer hängen, damit der Kran sie wieder füllt.

**Geprüft, ob ein Update schuld ist:** nein. Rund 13.000 Aufstellungen aus v0.31.0 mit einer Station auf Ebene 8 geladen, alle laufen in der neuen Version weiter. Auch wenn der Turm wächst, bleiben die Ketten heil. Die einzige Ausnahme sind 2 seltene Plätze ganz oben (Station auf Ebene 13, mit dem letzten Steg).

**Vermutliche Ursache** (Tobias' Spielstand liegt nicht vor): Ein Kran hebt höchstens 4 Ebenen. Hängt der zweite auf Ebene 3, ist auf 7 Schluss. Bis Ebene 8 reicht es nur, wenn er auf Ebene 4 hängt. Das Schild am Kran sagt dann nur, dass man noch einen zweiten Kran braucht, aber nicht, dass der vorhandene bloß eine Ebene zu tief hängt.

**Festgehalten:** die Antworten zum Aufzug (Nr. 247 bis 253) und der Vorschlag für einen Mast über 5 Ebenen (Nr. 254).

## v0.33.0 – Bis zur zweiten Etage (25.12.2026)

**Plan:** Von der ersten Etage an wachsen alle vier Pfeiler gleichzeitig weiter bis auf Höhe der zweiten: 4 × 1.000 Träger, danach sind es 11.000. Dazu 8 neue Ebenen je Pfeiler und 16 statt 8 Kräne. [Bild](entwuerfe/v0.33.0-zweite-etage.jpg)

**Was**
- **16 neue Bauabschnitte je Pfeiler** mit Prämien von 100 bis 250. Mit der Prämie bringt jeder Träger rund 3 Geld, wie bisher.
- **8 neue Ebenen je Pfeiler** mit Treppen, Stegen und Brettern. Der Pfeiler steht hier steiler, die Treppen haben deshalb alle außen neben dem Steg Platz bekommen.
- **Kräne:** 16, sobald die erste Etage steht. Nr. 9 bis 16 kosten 250 bis 390.
- **Richtungspfeil:** Er lag links über der Liste mit den Pfeilern, jetzt bleibt er darunter.
- **Zeichnen:** Träger am Turm werden schon 4 Meter früher vereinfacht. Zu sehen ist davon nichts, unten am Turm ist es ein Fünftel weniger Arbeit für die Grafik.
- **Spielstände:** Nichts wird umgerechnet. Wer die erste Etage schon fertig hat, bekommt eine Nachricht und baut sofort weiter.

**Beim Prüfen gefunden:** Ging man oben an einer neuen Treppe gleich zur Seite, hielt einen das Seil auf. Das Podest ist dort jetzt länger.

**Geprüft:** 194 Regel-Tests, davon zehn neue in `tests/hinauf.test.js`: Auf jedem neuen Steg kommt man zu Fuß ganz herum, die geprüften Laufwege haben überall Boden, Kräne bringen Träger an jedem Pfeiler bis nach oben, und die Mitte bleibt frei. Jeder der 11.000 Träger ist erreichbar. Neuer Browser-Test `hinauf.cjs` mit Maus und Tastatur, alle 23 Durchläufe grün, Bilder angesehen. Dreiecke: unten am Turm 457.000 statt 570.000, oben höchstens 625.000.

## v0.32.0 – Die erste Etage (25.12.2026)

**Plan:** Sobald alle vier Pfeiler stehen, baut man an allen zugleich weiter: 4 × 250 Träger für den Boden, der sie verbindet, danach sind es 7.000. Oben läuft man dann von Pfeiler zu Pfeiler. In der Mitte bleibt Platz für den Aufzug. [Bild](entwuerfe/v0.32.0-erste-etage.jpg)

**Was**
- **5 Felder je Pfeiler** mit je 50 Trägern und eigener Prämie (90 bis 120). Nach jedem Feld wächst der Holzboden mit, von seinem Rand erreicht man das nächste.
- **Bohlensteg:** Ist der erste von zwei Nachbarn fertig, führt ein schmaler Steg hinüber zum anderen. Das war im Plan nicht vorgesehen. Ohne ihn hätten Monteure eines fertigen Pfeilers bis ganz hinunter und drüben wieder hinauf gehen müssen, fünfmal so weit.
- **Anzeige:** oben links der Pfeiler, bei dem man steht, darunter klein die anderen drei.
- **Hinweis und Pfeil** führen oben hinüber, wenn das der kürzere Weg ist. Monteure laufen genauso.
- **Spielstände:** Die Nummern der alten Träger bleiben gleich, es wird nichts umgerechnet. Der oberste Steg ist vorn und an der Seite 0,45 breiter, was dort hängt, rückt beim Laden mit. Wer alle vier Pfeiler fertig hat, bekommt eine Nachricht und baut sofort weiter.

**Geprüft:** 184 Regel-Tests, davon acht neue in `tests/etage.test.js`: Jeder der 1.000 Träger ist vom Boden aus erreichbar, der schon liegt, und die geprüften Laufwege haben überall Boden unter den Füßen. Neuer Browser-Test `etage.cjs` mit Maus und Tastatur, alle 22 Durchläufe grün, Bilder angesehen. Rechenaufwand fast unverändert: 570.000 statt 562.000 Dreiecke.

## v0.31.0 – Brücke sofort (25.12.2026)

**Plan:** Die Brücke kam bei Tobias erst nach ein bis zwei Versuchen (Nr. 218). Sie soll sofort entstehen, und wenn es nicht geht, soll man wissen, warum.

**Was**
- **Direkt neben dem anderen Band anfangen:** Schon das erste Stück eines neuen Bands darf die Auffahrt sein. Das gilt auch neben einem Greifarm, er legt dann gleich darauf ab. An so einen Anfang schließt ein anderes Band nur geradeaus an.
- **Der Grund steht da,** wenn keine Brücke entsteht: Kurve, Abzweig, Ende eines Bands, eine andere Brücke, mehr als vier Bänder nebeneinander oder kein freies Stück davor oder dahinter. Das kommt nur, wenn gar kein Weg frei ist oder das Band weit außen herum muss.
- **Rauch:** Eingebaute Rührmaschinen und Walzmotoren an gekauften Öfen und Walzwerken rauchen beim Arbeiten. Ihr Aussehen bleibt (Nr. 219).

**Geprüft:** 176 Regel-Tests, davon drei neue in `tests/bruecke.test.js`. Der Browser-Test zur Brücke fängt jetzt auch direkt neben dem Band an. Alle Browser-Tests sind grün, Bilder von Brücke und Rauch angesehen.

## v0.30.2 – Plan für alle vier Pfeiler gleichzeitig (25.12.2026, nur Doku)

**Was:** Rückmeldung von Tobias und der Plan für v0.31.0 bis v0.33.0, dazu ein grober Entwurf der nächsten Turmteile. Am Spiel ändert sich nichts.

**Geprüft:** Tempo von Monteuren, Kran und Fabrik im Modell gemessen, Teile und Abstände am Entwurf gezählt, Rechenaufwand mit vier fertigen Pfeilern gemessen. Regel-Tests grün.

## v0.30.1 – Rückmeldung zu Öfen und Brücken, Plan für v0.31.0 (25.12.2026, nur Doku)

**Was:** Rückmeldung von Tobias festgehalten, die Ursachen gesucht und den Plan für v0.31.0 aufgeschrieben. Am Spiel ändert sich nichts.

**Gefunden**
- **Rührmaschine und Walzmotor fehlen nicht.** Neue Öfen und Walzwerke arbeiten im Modell genauso schnell von allein wie die ersten, auch wenn am ersten gar keine Maschine steht.
- **Man sieht die Rührmaschine kaum:** Am neuen Ofen hängt eine kleinere an der rechten Seitenwand, am ersten steht eine große vorn links. Von links ist die neue verdeckt. Der Walzmotor sieht an beiden gleich aus, nur raucht der neue nicht.
- **Brücke erst beim zweiten Versuch:** Fängt ein neues Band direkt neben dem anderen an, kommt „Hier ist kein Weg frei“. Mit einem Feld mehr Abstand klappt es. Der Hinweis nennt das nicht richtig.
- **Zwei Öfen, gemessen:** Mit je einem Greifarm an Erz und Kohle kommen höchstens 30 Blöcke je Minute heraus, egal wie weit der Ofen ausgebaut ist. Mit je zwei sind es bei Ofen Stufe 3 45, beim Hochofen 60. Ein zweiter Arm nur am Erz bringt nichts.

**Geprüft:** Messungen im Modell, Vergleichsbilder vom ersten und vom neuen Ofen und Walzwerk angesehen, Regel-Tests grün.

## v0.30.0 – Bandbrücken (25.12.2026)

**Plan:** Bänder sollen sich kreuzen können, damit man alles miteinander verbinden kann (Wunsch von Tobias, Nr. 210 und 211). Kein neues Werkzeug: Man zieht das Band einfach über das andere hinweg.

**Was** ([Bild](entwuerfe/v0.30.0-bandbruecken.jpg))
- **Brücke von selbst:** Führt der Weg quer über ein Band oder eine Gießrinne, steigt das neue Band davor an, führt hinüber und dahinter wieder hinunter. Beim Ziehen sieht man sie schon in der Vorschau, und der Text sagt „mit Brücke“. Zeigt man genau auf das fremde Band, steht dort, dass man dahinter zeigen muss.
- **Gleicher Preis,** 1 Geld je Stück. Höchstens 4 Stücke liegen oben.
- **Gießrinne unter einem Band:** Liegt das Band schon, hebt es sich über der neuen Rinne an.
- **Aufheben:** Q nimmt immer die ganze Brücke. Zeigt man auf die Brücke, ist sie gemeint und nicht das Band darunter.
- **Keine großen Schleifen mehr:** Bisher lief ein Band notfalls weit herum, nur um gerade in eine Station zu führen. Jetzt biegt es dann lieber am Eingang ab.
- **Aufbau:** `src/regeln/bruecke.js` (neu) weiß, wo es hinüber und darunter durch geht, `band.hoch` im Spielstand merkt sich die Stücke oben. Rasterhilfen liegen jetzt in `src/regeln/raster.js`. Die Zahlen stehen als `BRUECKE` in `src/daten/werte.js`.
- **Nebenbei berichtigt:** In Spielständen bis v0.13.0 konnte beim Umzug ein Band auf einem anderen anfangen.

**Gemessen im Modell:** vier Öfen, Erz und Kohle auf eigenen Bändern, zusammen 84 Stück und vier Brücken. Alle vier schmelzen gleich viel (je 14 bis 16 Blöcke in der Minute mit vier Greifarmen ohne Arbeiter). Die Wegsuche dauert im Schnitt 19 statt 15 Millisekunden.

**Geprüft:** 173 Regel-Tests, davon zehn neue in `tests/bruecke.test.js`, auch mit zufälligen Netzen: Es geht keine Ware und kein Geld verloren, und nie liegen zwei Bänder am Boden übereinander. Ein alter Test verlangte „nicht über ein anderes Band“ und prüft jetzt die Brücke. Neuer Browser-Test `bruecke.cjs` mit Maus und Stift, dazu die ganze Browser-Reihe in einem Lauf grün. Bilder von Brücken an vier Öfen, über einer Gießrinne und beim Ziehen angesehen.

## v0.29.0 – Ein Band für alle Öfen (25.12.2026)

**Plan:** Drei und vier Öfen sollen sich ohne kilometerlange Bänder versorgen lassen (Rückmeldung von Tobias, Nr. 209 und 211). Erz und Kohle fahren dafür zusammen auf einem Band ([Bild aus dem Plan](entwuerfe/v0.29.0-plan-ein-band.jpg)). Die Regeln ließen das schon zu, aber niemand sagte es einem, und es verteilte schlecht.

**Was** ([Bild](entwuerfe/v0.29.0-ein-band.jpg))
- **Verteilen berichtigt:** An einer Weiche zählten Erz und Kohle gemeinsam. Auf einem gemischten Band bekam deshalb der eine Ofen nur Erz, der andere nur Kohle. Jetzt zählt jede Ware für sich, und wem sie bald ausgeht, der kommt zuerst dran. Das hilft auch bei getrennten Bändern.
- **Schild am Ofen:** Ab zwei Öfen steht an jedem, was mit dem Band noch nicht bei ihm ankommt.
- **Erklärt** wird es beim Kauf eines Ofens, im Text beim Händler und beim Ziehen, sobald ein Band mit Erz auf eins mit Kohle trifft oder umgekehrt.
- **„Dampfantrieb“** im Techbaum: 8 statt 4 Bandstücke je Sekunde, 400 Geld, ab dem ersten fertigen Pfeiler.
- **Keine festen Eingänge** am Ofen (Nr. 212).

**Gemessen im Modell** (vier Hochöfen an einem Band mit 32 bis 34 Stück, Eisen sofort abgenommen, höchstens möglich 144 Blöcke je Minute)
- Zwei Greifarme je Haufen, ohne Arbeiter: vorher 0 Blöcke in den ersten drei Minuten, jetzt 19 in der ersten und danach 54 bis 59 je Minute.
- Vier Greifarme je Haufen mit Führern auf Stufe 3 und Dampfantrieb: 143 je Minute, alle vier Öfen gleich viel.

**Geprüft:** 163 Regel-Tests, davon zwei neue in `tests/werke.test.js`. Die ganze Browser-Reihe in einem Lauf grün, die komplette Ausgabe durchgesehen. Bilder von Schildern, Kaufmenü und Hinweis angesehen. Dabei lagen die Schilder halb in der Ofenwand, jetzt stehen sie davor.

## v0.28.0 – Der erste Arbeiter kostet 50 (25.12.2026)

**Plan:** Der erste Arbeiter soll sich schon am ersten Pfeiler lohnen (Wunsch von Tobias, Nr. 208).

**Was** ([Bild](entwuerfe/v0.28.0-erster-arbeiter.jpg))
- **Der erste in jedem der sechs Berufe kostet 50,** egal wie selten. Der volle Preis steht durchgestrichen daneben, die Karte erklärt es, und die Meldung bei 500 Trägern nennt es auch.
- **Je Beruf nur einmal:** Entlassen und neu einstellen hilft nicht. In älteren Spielständen zählen die Berufe, in denen man schon jemanden hat.
- **Aufbau:** Der Betrag steht als `MARKT.erster` in `src/daten/arbeiter.js`, `schonEingestellt` im Spielstand merkt sich die Berufe.

**Gemessen mit dem Bot:** Mit einem Schmelzer für 50 steht der erste Pfeiler nach 2,0 Stunden, genauso schnell wie ohne. Vorher waren es mit ihm 2,1. Nimmt er bei der ersten Gelegenheit einen aus jedem Beruf, sind es 2,1.

**Geprüft:** 161 Regel-Tests, davon einer neu. Alle Browser-Tests. Der Durchlauf „Ende“ war zuerst rot, und zwar **schon seit v0.27.0:** Der Test-Spieler folgte dem neuen Hinweis zum Stand für Arbeiter und schloss das Fenster nicht mehr. Im Spiel war nichts kaputt. Der Test startet jetzt mit einem Spielstand, in dem man den Stand schon kennt, und ist danach einzeln grün gelaufen.

## v0.27.0 – Arbeiter ab 500 Trägern (25.12.2026)

**Plan:** Arbeiter nicht erst nach dem ersten Pfeiler, sondern sobald die ersten 500 Träger sitzen (Wunsch von Tobias, Nr. 204). So kann man sein Geld früher zum Beispiel für jemanden am Ofen ausgeben.

**Was** ([Bild](entwuerfe/v0.27.0-arbeiter-ab-500.jpg))
- **Mit dem 500. Träger** öffnen der Stand für Arbeiter und die Ausbildung, mit einer eigenen Meldung. Lehrplätze und Kantine im Techbaum gehen mit auf, und auch gestreikt werden kann dann schon.
- **Neuer Platz** auf dem ersten Bauplatz, rechts neben und hinter den beiden anderen Ständen. Ist dort schon gebaut, rücken sie an die nächste freie Stelle.
- **Ältere Spielstände:** Wer Arbeiter schon hatte, behält Stand und Ausbildung, wo sie sind. Wer zwischen 500 und 1.500 Trägern war, bekommt sie beim Laden.
- **Aufbau:** Die Zahl steht als `ARBEITER_AB` in `src/daten/baustelle.js`. `mitArbeitern` im Spielstand merkt sich, dass die Stände da sind.

**Gemessen mit dem Bot**
- Der erste Pfeiler bleibt bei 2,0 Stunden, das Automatisieren bei 42 Minuten.
- **Der Schub am ersten Pfeiler ist klein:** 8 %, wenn alle Plätze kostenlos mit Standard-Leuten besetzt sind. Der Bot trägt alles selbst und ist drei Viertel der Zeit unterwegs, die Maschinen bremsen ihn kaum.
- **Bezahlt rechnen sie sich dort für ihn nicht:** mit einem Schmelzer 2,1 Stunden. Stellt er bei jeder Gelegenheit jemanden ein, sind es rund 2,8, weil die Kräne später kommen. An den Preisen wurde nichts geändert (Nr. 207).

**Geprüft:** 160 Regel-Tests, davon zwei neue in `tests/arbeiter.test.js` (belegter Platz, ältere Spielstände). Browser-Tests: Der Durchlauf „Ende“ war rot und wurde übersehen (berichtigt in v0.28.0), die übrigen waren grün. Der Test zum Abzweigen war zuerst rot, weil sein Aufbau die Bänder mitten durch den neuen Stand legt. Er stellt die Stände jetzt an den alten Platz und ist danach einzeln grün gelaufen. Bilder der neuen Stände von nah und fern angesehen.

## v0.26.0 – Weitere Öfen und Walzwerke (25.12.2026)

**Plan:** Die Fabrik soll am Anfang und in der Mitte des Spiels immer weiter wachsen (Ziel von Tobias, Nr. 198). Dafür bis zu vier Öfen und vier Walzwerke, und ein Ofen schafft nur noch so viel wie ein Walzwerk, damit sich jeder weitere lohnt.

**Was** ([Bild](entwuerfe/v0.26.0-weitere-oefen.jpg))
- **Kaufen** bei „Werkzeuge und Maschinen“: ein zweiter Ofen und ein zweites Walzwerk nach dem ersten Pfeiler, bis zu vier nach dem zweiten. Ofen 500, 900 und 1.400, Walzwerk 400, 700 und 1.000.
- **Hinstellen, drehen, umstellen, einlagern, verkaufen** wie alles andere. Öfen nur auf dem ersten Bauplatz. Beim Verkaufen kommt der Inhalt in den ersten Ofen oder auf das erste Walzwerk.
- **Eigener Vorrat, eigene Gießrinne, eigener Arbeiter.** Rührmaschine und Walzmotor sind eingebaut, auch als Modell: Am Ofen hängt ein kleines Rührwerk an der Seitenwand. Verbesserungen aus dem Techbaum gelten für alle, und man sieht sie an jedem.
- **Bänder und Rinnen verteilen** auf mehrere Öfen und Walzwerke gleich viel. Ist einer voll, fährt alles zum anderen.
- **Schmelzzeit** wächst mit der Ausbaustufe: 5 / 6,5 / 8 / 9 / 10 / 13,3 Sekunden für 1 / 2 / 3 / 4 / 5 / 8 Blöcke.
- **Grenzen:** Formen 12, 18 und 24, Greifarme 12, 20 und 30, je nachdem, wie viele Pfeiler stehen.
- **Laden:** Im Regal stehen Bild und Preis auf niedrigen Bildschirmen nebeneinander, damit die neue Reihe ohne Rollen passt.

**Gemessen**
- Der erste Pfeiler bleibt gleich: Automatisieren nach 42 Minuten, fertig nach 2,0 Stunden.
- Ohne Arbeiter macht ein Ofen mit drei Formen 21 Träger je Minute, zwei Öfen und zwei Walzwerke mit neun Formen 51. Drei und vier sind nur gerechnet (90 und 120), nicht gemessen.
- Eine Fabrik mit Hochofen und voll ausgebildeten Leuten, aber **ohne Schmelzer,** wird langsamer: 36 statt 55. Ein Schmelzer oder ein zweiter Ofen gleicht das aus.
- Alles zugleich (vier Öfen, vier Walzwerke, 24 Formen, 30 Greifarme, acht Kräne, vier Pfeiler) kostet im ungünstigsten Blick 584.000 Dreiecke und 1.272 Zeichenaufrufe. Ohne die sechs zusätzlichen Öfen und Walzwerke wären es 516.000 und 1.060. Auf dem Tablet kann Claude nicht messen.

**Geprüft:** 158 Regel-Tests, davon 10 neue in `tests/werke.test.js`. Alle Browser-Tests, dazu der neue `tests/browser/werke.cjs`: kaufen, hinstellen, von Hand füllen, walzen, umstellen, laden, verkaufen. Bilder von allen Seiten angesehen, den Laden bei sechs Fenstergrößen.

## v0.25.1 – Plan für mehr Fabrik nachgerechnet, Grafik eingeplant (25.12.2026, nur Doku)

**Was:** Tobias' Ziel für den Spielverlauf festgehalten (Nr. 198), den Plan für v0.26.0 darauf ausgerichtet und mit dem Bot nachgemessen (Nr. 199). Die Grafik für die fertige Fassung ist jetzt fest eingeplant (Nr. 200), mit zehn Techniken und einer Reihenfolge. Am Spiel ändert sich nichts.

## v0.25.0 – Die letzten zwei Pfeiler (25.12.2026)

**Plan:** Der Bauplatz öffnet sich nach hinten, sobald der zweite Pfeiler steht. Pfeiler 3 und 4 kommen zusammen, und man baut an beiden gleichzeitig. Dazu zwei Punkte aus Tobias' Rückmeldung: mehr Kräne und ein klarer Hinweis, wie man Bänder abzweigt.

**Was** ([Bild](entwuerfe/v0.25.0-vier-pfeiler.jpg))
- **Pfeiler 3 und 4** mit je 1.500 Trägern, gespiegelt samt Gerüst, Treppen, Brettern, Heuhaufen und Prämien. Der Zaun hinten verschwindet, der Platz reicht bis kurz vor die Bäume an der Seine.
- **Gleichzeitig bauen:** Man setzt an dem Pfeiler ein, bei dem man steht. Jeder hat seinen eigenen Bauabschnitt. Die Anzeige oben links zeigt diesen Pfeiler und darunter klein den anderen.
- **Monteure** bauen an dem Pfeiler, an dem ihre Sammelstation steht.
- **Kräne:** höchstens 3, mit dem ersten fertigen Pfeiler 4, mit dem zweiten 8. Beim Händler steht, wann es mehr gibt.
- **Abzweigen erklärt:** Wer mit B dicht neben ein Band zeigt, liest dort, dass man das Band selbst anklicken muss. Es steht auch im Techbaum und in der Meldung zum ersten fertigen Pfeiler.
- **Ältere Spielstände** laufen weiter. Der bisherige Zähler wird auf die Pfeiler verteilt.
- **Flüssig bleiben:** Pfeiler, Gerüst und Heuhaufen gibt es jetzt in drei Genauigkeiten je nach Entfernung. Zwei Pfeiler kosten damit weniger als vorher.
- **Aufbau:** Jeder Pfeiler hat seinen eigenen Stand (`jePfeiler` in `src/regeln/turmbau.js`), `platziert` bleibt die Summe.

**Gemessen** (Dreiecke mit Schatten, höchster Wert)

| Blick | v0.24.1, zwei Pfeiler | v0.25.0, vier Pfeiler |
|---|---|---|
| Fabrik | 370.000 | 363.000 |
| Ungünstigster Blick | 530.000 | 541.000 |

**Geprüft:** 148 Regel-Tests, neu `vier` (Reihenfolge, Spiegeln, beide Pfeiler zugleich, Kräne, alte Spielstände, und der Bot trägt und klettert auch hinten). 18 Browser-Läufe, neu `vier` mit Maus und Tastatur. Bilder aller neuen Stellen angesehen. **Offen:** Ob es am Tablet flüssig bleibt, kann nur Tobias sagen.

## v0.24.1 – Plan für vier Pfeiler und mehr Fabrik (25.12.2026, nur Doku)

**Was:** Zwei Antworten von Tobias zu weiteren Öfen und Walzwerken festgehalten (Entscheidungen Nr. 190 und 191) und den Plan ab v0.25.0 ausgearbeitet, damit ein neuer Chat damit weitermachen kann. Er steht oben im Ausblick, mit Messwerten und offenen Fragen. Am Spiel ändert sich nichts.

## v0.24.0 – Bänder abzweigen (25.12.2026)

**Plan:** Eine Fabrik soll beide Pfeiler beliefern können, später alle vier. Bisher konnten Bänder zusammenlaufen, aber nicht auseinander, und ein Greifarm kannte nur ein Band. Tobias' Vorgaben: bis zu drei Richtungen, immer gerade, und nur ein Greifarm je Walzwerk.

**Was** ([Bild](entwuerfe/v0.24.0-abzweig.jpg))
- **Abzweigen** mit B auf jedem Bandstück, auch mitten beim Legen, mit Maus, Tastatur und Stift. Am Abzweig geht der Rand auf, dort liegt eine Drehscheibe, und Pfeile zeigen in jede Richtung.
- **Verteilen:** Jede Station bekommt gleich viel, auch bei mehreren Abzweigen hintereinander. Volle und unfertige Äste werden übersprungen.
- **Greifarm:** belädt alle Bänder abwechselnd, die bei ihm anfangen. „Hier fehlt ein Greifarm“ steht dort nicht mehr zu Unrecht.
- **Je Walzwerk nur ein Greifarm.** Beim Hinstellen steht dabei, warum es nicht geht. Ein zweiter aus einem älteren Spielstand hält an und erklärt es auf einem Schild.
- **Ältere Spielstände:** Was dicht neben einem anderen Band anfängt und keinen Greifarm hat, wird beim Laden zum Abzweig.
- **Genauer zeigen:** Bei Bändern zählt jetzt das Stück, das man sieht, und nicht mehr der Boden dahinter.
- **Behoben:** Auf dem Weg zum zweiten Pfeiler war die grüne Vorschau beim Bandlegen unsichtbar.
- **Aufbau:** Wer mit wem verbunden ist, steht jetzt in `src/regeln/netz.js`. Ein Ast ist ein eigenes Band und merkt sich, von welchem Stück er abgeht.

**Gemessen** (ohne Arbeiter, Träger je Minute): ein Greifarm mit zwei Bändern 15 und 15 statt 30 und 0, ein Abzweig 15 und 15, 14 Stationen an einem Band je 2,1 bis 2,2. Den Weg für ein Band zu suchen geht etwa dreimal so schnell wie vorher.

**Geprüft:** 137 Regel-Tests, neu `abzweig` (drei Richtungen, vier Stationen hintereinander, volle und lose Äste, Aufheben, Laden, 40 zufällige Netze ohne Verlust). 16 Browser-Läufe, neu `abzweig` mit Maus, Tastatur und Stift. Bilder angesehen. `band` zeigt jetzt auf die Oberseite des Bands statt auf den Boden darunter.

## v0.23.0 – Streik (25.12.2026)

**Plan (Entscheidung Nr. 176):** Arbeiter machen die Fabrik schnell. Damit man sich trotzdem ab und zu kümmern muss, streiken sie. Das soll witzig sein, zu Paris passen und schnell zu lösen sein.

**Was** ([Bild](entwuerfe/v0.23.0-streik.jpg))
- **Der Streik** kommt nach 5, 8 oder 10 Minuten Ruhe. Einer fängt an, alle 20 Sekunden macht der Nächste mit. Maschinen laufen ohne Schub weiter, Monteure hören auf. Streikende stehen mit einem Schild „GRÈVE“ an ihrer Maschine, in „Meine Mannschaft“ sind ihre Karten rot.
- **Löschwagen der Polizei:** fährt die Zufahrt herauf und stellt sich quer in den Eingang, ein Polizist steht daneben. Eigener Entwurf aus einfachen Körpern.
- **Schlauch:** am Wagen holen, hinschauen und E halten. Der Schlauch liegt dort am Boden, wo man gelaufen ist. Mit dem Stift folgt das Wasser der Spitze.
- **Danach** 30 Sekunden lang 50 Prozent schneller.
- **Kantine** im Techbaum (320) verlängert die Ruhe auf 10 bis 15 Minuten und steht dann an der Ausbildung.
- **Speichern:** Lädt man mitten im Streik, geht er weiter. Der Schlauch hängt dann wieder am Wagen.
- **Zeichnen:** Funken, Schnipsel und Wassertropfen werden nur noch gezeichnet, wenn sie gerade fliegen.

**Gemessen:** Mit zwei fast fertigen Pfeilern und 20 Arbeitern sind es 257.000 Dreiecke statt 265.000 in v0.22.0, beim Streik mit Löschwagen 252.000 (die Monteure tragen dann nichts). Auf dem Tablet kann Claude nicht messen, und wie das Wasser klingt, auch nicht.

**Geprüft:** 125 Regel-Tests, neu `streik` (Uhr mit und ohne Kantine, Ansteckung, Tempo, nass spritzen, Schlauch loslassen, Laden). 15 Browser-Läufe, neu `streik` mit Tastatur und Stift. Bilder angesehen. Der Test-Bot schaut jetzt das Richtige an, wenn er eng zwischen zwei Stationen steht. Vorher blieb er dort in einem ausgewürfelten Spielstand hängen, im Spiel selbst kam man weiter. Zwei ältere Browser-Läufe (`umbau`, `abgeben`) hingen vom Zufall ab und prüfen jetzt genauer.

## v0.22.0 – Arbeiter und Ausbildung (25.12.2026)

**Plan (Entscheidungen Nr. 169 bis 175):** Am Ende des ersten Pfeilers läuft die Fabrik allein. Mit dem zweiten braucht man mehr Eisen, und dafür kommen Arbeiter. Sie ersetzen die Upgrades, die Maschinen schneller machen. Jede Maschine braucht ihren eigenen, man setzt sie selbst ein und sieht sie arbeiten.

**Was** ([Bild](entwuerfe/v0.22.0-arbeiter.jpg))
- **Dritter Stand** mit drei Leuten im Angebot, alle 3 Minuten neu. Vier Seltenheiten, erkennbar an der Helmfarbe, jeder mit französischem Namen.
- **Sechs Berufe:** Schmelzer, Kühler, Walzer, Greifarmführer, Kranführer und Monteur. Man trägt sie in den Händen und setzt sie mit E in ihre Maschine. Dort kurbeln, schüren, pusten und schalten sie.
- **Ausbildung** neben dem Stand: Ambosse und eine Bank für Ersatzleute. Fünf Stufen, kostet nur Zeit. Zweiter und dritter Lehrplatz im Techbaum auf der neuen Seite „Arbeiter“.
- **Monteure** holen Träger aus ihrer Sammelstation, laufen über Treppe und Stege und setzen sie selbst ein.
- **Fenster „Meine Mannschaft“** mit allen Leuten nach Berufen. Schaut man einen Arbeiter an und drückt E, öffnet sich gleich seine Karte.
- **Weggefallen:** Heißer Wind, Winderhitzer, Geölte Walzen, Lange Kurbel, Feuchter Sand, Kühlwasser, Flinke Greifarme, Dampfgreifer. Die Dampfwinde hebt weiter 20 Träger, aber nicht mehr schneller. Wer etwas davon hatte, bekommt das Geld zurück.

**Gemessen:** Fabrik aus dem Bot-Spielstand 30 Träger je Minute ohne Arbeiter, 35 mit Standard-Leuten an allen 20 Plätzen, 54 voll ausgebildet, 73 mit mythischen. Der erste Pfeiler steht für den Bot nach 2,0 Stunden. 20 Arbeiter kosten rund 26.000 Dreiecke, etwa ein Zehntel mehr als ohne sie. Nur ihr Rumpf wirft Schatten, das spart wieder etwas. Auf dem Tablet kann Claude nicht messen.

**Geprüft:** 118 Regel-Tests, neu `arbeiter` (Angebot, Einsetzen, Tauschen, Ausbilden, Monteure, Speichern, Rückzahlung). 14 Browser-Läufe, neu `arbeiter` mit Tastatur, Maus und Stift. Bilder von allen Berufen, Fenstern und Händen angesehen. Der Test-Bot spart jetzt erst für die ganze Gießrinne und springt am Steg neben einem Kran hinunter statt dagegen.

## v0.21.0 – Der zweite Pfeiler (25.12.2026)

**Plan (Entscheidungen Nr. 167 und 168):** Der erste Pfeiler ist das Spiel bis hierher. Danach soll es ohne Bruch weitergehen: mehr Platz, der nächste Pfeiler, und das Eisen muss weiter laufen. Tobias testet erst, wenn auch Arbeiter und Streik drin sind.

**Was** ([Bild](entwuerfe/v0.21.0-zweiter-pfeiler.jpg))
- **Der Zaun geht auf:** Mit dem 1.500. Träger verschwinden rechts Zaun, Bäume und Kisten. Der Bauplatz reicht jetzt bis hinter den zweiten Pfeiler, ein breiter Weg führt hinüber (zu Fuß etwa 5 Sekunden).
- **Der zweite Pfeiler:** 1.500 Träger, dieselben 25 Bauabschnitte und Prämien, seitenverkehrt zum ersten. Eigene Treppe, Stege, Bretter und Heuhaufen. Aufhängen kann man dort vorn und rechts.
- **Bauen auf der neuen Fläche:** alles außer Ofen, Erz und Kohle. Das Spiel sagt es, wenn man es versucht.
- **Pfeil und Hinweise:** führen vom fertigen Pfeiler hinunter und hinüber. Oben links steht jetzt „Pfeiler 1“ oder „Pfeiler 2“ mit dem Zähler.
- **Schatten** wandern auf der neuen Fläche mit der Figur mit.
- **Zeichnen:** Was weiter als rund 17 Einheiten weg ist, bekommt ein einfacheres Modell (Träger 12 statt 36 Dreiecke, Stege ohne einzelne Bohlen und Seile).

**Gemessen** mit beiden fast fertigen Pfeilern: Vom Bild über beide Pfeiler blieben 341.000 statt 456.000 Dreiecke mit neuen Schatten und 236.000 statt 324.000 ohne. Das ist etwa so viel wie in v0.20.0 mit einem Pfeiler. Auf dem Tablet kann Claude nicht messen. Der Bot braucht für die ersten 25 Träger am zweiten Pfeiler 3,4 Sekunden je Stück, solange dort noch nichts steht.

**Geprüft:** 105 Regel-Tests, neu `zweiter` (Zaun, Weg, wo was stehen darf, Kran, Pfeil, Laden), dazu erreicht man alle 3.000 Teile. 13 Browser-Läufe, neu `zweiter`: letzter Träger, hinüberlaufen, bauen, einsetzen, Treppe, aufhängen, laden. Bilder angesehen.

## v0.20.1 – Fragerunde zu Pfeiler 2 und Arbeitern (25.12.2026, nur Doku)

**Was:** Vier Fragerunden mit Tobias („Grill Me“) zum zweiten Pfeiler, zu Arbeitern und Streik. Ergebnis sind die Entscheidungen Nr. 167 bis 177 und der Plan oben im Ausblick. Am Spiel ändert sich nichts.

## v0.20.0 – Flüssiger und aufgeräumter (25.12.2026)

**Plan (Entscheidungen Nr. 161 bis 166):** Die fünf Punkte aus der Rückmeldung zu v0.19.0: weniger Zeichenarbeit, einlagern und verkaufen, Bohlenweg weg, einrasten am Förderband, Stärke bis 8.

**Was** ([Bild](entwuerfe/v0.20.0-fluessig-und-aufgeraeumt.jpg))
- **Flüssiger:** Träger in Sammelstationen haben keine Nieten mehr (36 statt 372 Dreiecke). Schatten werden nur bei jedem zweiten Bild neu berechnet, höchstens vierzigmal in der Sekunde. Der Turm ist in Scheiben geteilt, volle Lager und Scheiben außerhalb des Bildes werden übersprungen. Reicht das nicht, sinkt die Schärfe etwas früher als bisher.
- **Einlagern und verkaufen:** Nach Q stehen unten „X Ins Lager“ und „V Verkaufen“ mit dem Betrag. Es gibt genau so viel zurück, wie das letzte Stück gekostet hat. Inhalt geht nicht verloren. Die letzte Form kann man nur weglegen. Liegt Verschiedenes im Lager, wechselt B.
- **Bohlenweg:** verschwindet mit dem ersten Förderband oder der ersten Gießrinne. Vor den Ständen bleibt er.
- **Einrasten:** Formen rasten am Bandrand ein, mit genau Platz für einen Greifarm oder gegenüber einer Reihe auf der anderen Seite. Greifarme rasten am Bandrand ein, mitten vor einer Form. F schaltet beides aus.
- **Stärke bis 8:** Von 5 auf 8 sind es 940 XP. Die Hantel wächst weiter, das Trägerbündel auf der Schulter bleibt so klein, dass man daran vorbeisieht. Wer schon Stärke 5 hat, kann sofort weitertrainieren.

**Gemessen** mit einem nachgebauten Stand (1.366 Träger, drei volle Lager), oben am Turm

| | v0.19.1 | v0.20.0 |
|---|---|---|
| Dreiecke bei einem Bild mit neuen Schatten | 590.691 | 380.547 |
| Dreiecke bei einem Bild ohne | gab es nicht | 194.989 |
| im Schnitt | 590.691 | rund 288.000 |

Ob es damit auf dem Tablet nicht mehr ruckelt, kann Claude nicht messen. Beim Einsetzen mit vollen Lagern schafft der Bot mit Stärke 8 rund 66 Träger je Minute statt 52. Preise und Tempo bis zum fertigen Pfeiler sind unverändert.

**Geprüft:** 98 Regel-Tests und zwölf Browser-Läufe, neu `abgeben` (einlagern, verkaufen, wechseln und einrasten mit Tastatur und Stift, Bohlen weg, Dreiecke bei vollen Lagern). Bilder angesehen.

## v0.19.1 – Rückmeldung zu v0.19.0 und Plan (25.12.2026, nur Doku)

**Was:** Tobias' Rückmeldung bei 1.366 von 1.500 Trägern festgehalten, im Spiel nachgeprüft und daraus den Plan für die nächsten Versionen gemacht (oben im Ausblick).

**Nachgeprüft**
- **Ruckeln:** Mit einem ähnlichen Stand zeichnet das Spiel oben am Turm rund 590.000 Dreiecke je Bild, am Anfang 240.000. Gut ein Drittel davon sind die Träger in drei vollen Sammelstationen: Jeder ist mit allen Nieten gezeichnet, auch die verdeckten, und für den Schatten noch einmal. Die eingebauten Träger am Turm machen ein Sechstel aus. Das Rechnen selbst braucht nur etwa 1 Millisekunde je Bild. Auf dem Tablet kann Claude nicht messen.
- **Bohlenweg:** reine Dekoration. Formen, Bänder und Greifarme passen überall darauf.
- **Zweites Förderband:** Seit v0.19.0 reicht ein Greifarm 1,3 Einheiten weit, also auch über ein Band hinweg auf das nächste. Ein Band zwischen zwei Reihen genügt. Einrasten kann man daran bisher aber nicht.
- **Greifarme weglegen:** geht wirklich nicht. Nach Q kann man nur neu hinstellen oder abbrechen.
- **Engpass:** Die Fabrik schafft mit 6 Formen etwa 55 Träger je Minute. Der Test-Bot setzt mit vollen Lagern und Stärke 5 höchstens 52 je Minute ein, ein Mensch weniger. Schnellere Maschinen bringen deshalb gerade nichts. Mit Stärke 8 sind es 66, mit Stärke 10 nicht mehr.
- **Geld:** Alles Wichtige ist gekauft. Bis zum Ende des Pfeilers kommen noch gut 500 dazu, für die es nichts gibt.

## v0.19.0 – Bauen leichter (25.12.2026)

**Plan (Entscheidungen Nr. 156 bis 160):** Die Fehler aus v0.18.1 beheben und das Bauen von Bändern und Rinnen einfacher machen, beides in einem Schritt. Beim Greifarm hat Tobias den Plan geändert: Er soll von Anfang an im Umkreis nehmen, Verbesserungen machen ihn nur schneller.

**Was** ([Bild](entwuerfe/v0.19.0-bauen-leichter.jpg))
- **Greifarm:** nimmt reihum alles im Kreis von 1,3 Einheiten, vom ersten an. Beim Hinstellen zeigt ein weißer Kreis die Reichweite, und es steht dabei, was er nimmt, zum Beispiel „Blöcke aus 3 Formen“. Aus „Doppelte Greifer“ wird „Dampfgreifer“: gleicher Preis, noch einmal doppelt so schnell. Wer es schon gekauft hat, behält es.
- **Gießrinne verzweigen:** Auf ein beliebiges Stück zeigen, klicken, in eine andere Richtung weiterlegen. Das Eisen läuft in alle Äste. Die Rinne hat jetzt überall Ziegel.
- **Band oder Rinne wählen:** B öffnet das Bauen, unten stehen beide zur Wahl, B wechselt, der Stift tippt darauf.
- **Esc, Enter oder „Fertig“** beenden das Bauen. Beim Hinstellen bricht Esc ab. Erst wenn man nichts baut, öffnet Esc das Menü.
- **Springen:** Über Formen kommt man mit jeder Sprungkraft und kann darauf stehen. Zu Fuß halten sie weiter auf.
- **Kran:** Hängt eine Station zu hoch, nennt das Schild das passende Upgrade.

**Nebenbei behoben:** Setzt der Stift auf und zieht sofort weiter, fängt das Band jetzt dort an, wo er aufgesetzt hat. Vorher zählte die Stelle, an der er einen Moment später war.

**Folge:** Die Zeiten bleiben fast gleich: Pfeiler beim Bot nach 2,2 Stunden, am Ende 2,3 statt 2,2 Sekunden je Träger.

**Geprüft:** 90 Regel-Tests, davon 4 neue (Rinne mit Ästen, Bauen wechseln und neu ansetzen, Greifarm reihum, auf und über eine Form springen). Alle elf Browser-Läufe. Neu darin: auswählen und abzweigen mit Maus und Stift, Esc beim Legen, beim Hinstellen und im Menü, Sprung über eine Form. Bilder angesehen. Nicht prüfbar war, ob Esc am Tablet zugleich das Vollbild beendet.

## v0.18.1 – Rückmeldung zu v0.15.0 bis v0.18.0 und Plan (25.12.2026, nur Doku)

**Was:** Tobias' Rückmeldung festgehalten, jeden Punkt im Spiel nachgeprüft und daraus den Plan für v0.18.2 und v0.19.0 gemacht (oben im Ausblick).

**Nachgeprüft**
- **Doppelte Greifer wirken an Formen gar nicht.** Der Greifarm nimmt beide Stücke immer aus derselben Quelle, in einer Form liegt aber nur ein Block. Sie helfen bisher nur an Haufen, Walzwerk und Sammelstation. Das ist ein Fehler.
- **Eine Rinne lässt sich nicht verzweigen.** Sie fängt nur vorn am Ofen an, an zwei Stellen nebeneinander. Überall sonst beginnt mit B ein Förderband, auch direkt neben einer Rinne. Zwei getrennte Rinnen, eine nach links und eine nach rechts, gehen.
- **Über Formen springen geht mit keiner Sprungkraft.** Am Boden hält jedes Hindernis auf, egal wie niedrig. Eine Form ist 0,3 hoch, der kleinste Sprung 0,65.
- **Der Riesenmast (4 Ebenen, 140 Geld) ist da,** im Techbaum auf der Seite „Baustelle“ unter „Hoher Mast“. Wer ihn braucht, erfährt das am Kran aber nicht.
- **Auf Tobias' Bild gefunden:** Jeder zweite Stein der Gießrinne hat keine Ziegel. Seine Farbe steht nicht in der Liste der Ziegelfarben.

## v0.18.0 – Kran (25.12.2026)

**Plan (Entscheidungen Nr. 90, 118 und 146):** Oben am Turm kostet das Hochtragen die meiste Zeit. Ein Kran hebt Träger von einer Sammelstation am Boden zu einer zweiten oben am Steg. Ursprünglich sollte Tobias vorher ein Bild sehen. Tobias hat dann um alle Schritte am Stück gebeten, das Bild gibt es deshalb erst mit der fertigen Version.

**Was** ([Bild](entwuerfe/v0.18.0-kran.jpg))
- **Kran** (Bauplan 60 bei den Upgrades, dann 90, 110 und 130 bei den Werkzeugen, höchstens drei): Gittermast aus Holz, drehbarer Ausleger, Laufkatze, Haken. Er hebt 10 Träger über 2 Ebenen, schwenkt, legt ab und fährt leer zurück. Alles ist zu sehen, auch die Last am Haken.
- **Sammelstationen oben:** auf den Steg gehen, Q, vorn oder links über das Seil schauen, E. Sie hängt dort auf einer kleinen Bühne und lässt sich jederzeit umhängen.
- **Kette:** Auch der Kran selbst kann oben am Steg hängen und dort weiterheben. So kommen Träger bis auf Ebene 8.
- **Verbesserungen** (Techbaum, Seite „Baustelle“): 3 Ebenen, 4 Ebenen, Dampfwinde mit 20 Trägern und mehr Tempo.
- **Hilfen:** Beim Hinstellen steht dabei, auf welche Ebene er hebt. Fehlt etwas, hängt ein Schild am Kran. Der Pfeil führt zu der Sammelstation, von der aus der ganze Weg am kürzesten ist, auch nach oben.

**Folge:** Der Pfeiler dauert beim Bot 2,2 statt 2,8 Stunden, am Ende 2,2 statt 6,2 Sekunden je Träger. Alles zusammen kostet jetzt fast so viel, wie ein Pfeiler einbringt. So gibt es bis zum Schluss etwas zu kaufen.

**Geprüft:** 86 Regel-Tests, davon 7 neue (heben ohne Verlust, volle Stationen, Höhen, Ketten, Plätze an allen acht Stegen, umbauen und speichern mitten im Heben, Weg des Pfeils). Alle elf Browser-Läufe, der neue kauft, stellt auf, hängt oben auf und hängt mit dem Stift um. Bilder aus zehn Blickwinkeln angesehen. Die Töne hat Claude nicht gehört.

## v0.17.0 – Laufband und Sprungglocke (25.12.2026)

**Plan (Entscheidungen Nr. 103, 109 und 124):** Zur Stärke kommen Tempo und Sprungkraft, jeder Wert mit eigenem Level und einem anderen kleinen Spiel. Beides war erst sinnvoll, seit man auf den Turm steigt.

**Was** ([Bild](entwuerfe/v0.17.0-laufband-und-sprungglocke.jpg))
- **Laufband:** Fußspuren kommen im Takt angelaufen, bei jedem Schritt drückt man. Mit jedem Treffer wird das Band schneller, die Uhr am Griff zeigt es. Jede Stufe läuft man überall 8 % schneller.
- **Sprungglocke:** E halten, im grünen Bereich loslassen. Man springt wirklich hoch und schlägt mit der Faust die Glocke an. Mit jeder Stufe hängt sie höher, von 0,65 auf 1,3 Einheiten. Ab Stufe 3 kommt man am Turm auf die Bretter mit rotem Rand.
- **Menü:** zeigt alle drei Werte mit XP.
- **Alte Spielstände:** Steht am Platz der neuen Geräte schon etwas, bekommen sie den nächsten freien. Nichts anderes rückt.

**Folge:** Der Pfeiler dauert beim Bot 2,8 statt 3,2 Stunden, am Ende 6,2 statt 8 Sekunden je Träger.

**Geprüft:** 79 Regel-Tests, davon 7 neue (Takt, verpasste Schritte, Stift, Lauftempo, Sprunghöhe, rote Bretter auf jeder Ebene mit jeder Stufe, alte Spielstände). Alle zehn Browser-Läufe, der neue bedient beide Geräte mit Taste und Stift. Bilder angesehen. Wie sich der Takt anfühlt und anhört, kann Claude nicht beurteilen.

## v0.16.0 – Sammelstation statt Seilzug (24.12.2026)

**Plan (Entscheidungen Nr. 110 bis 113 und 117):** Der Seilzug baute Träger von allein ein. Tobias möchte jeden Träger selbst einsetzen. Dafür bringen die Bänder sie in ein Zwischenlager am Turm.

**Was** ([Bild](entwuerfe/v0.16.0-sammelstation.jpg))
- **Sammelstation** (Händler für Werkzeuge, 25 Geld, jede weitere 5 mehr): Holzrost mit Rungen, der Stapel wächst sichtbar, eine Tafel zeigt die Anzahl. Frei hinstellbar, vier Eingänge für Bänder, der Inhalt zieht beim Umstellen mit.
- **Platz** 10, mit Verbesserungen 25, 50 und 100. Dafür gibt es im Techbaum die neue Seite „Baustelle“.
- **Voll heißt voll:** Dann hält das Band an. Der Walzmotor wartet, sobald 20 Träger auf dem Tisch liegen.
- **Der Seilzug ist weg.** In alten Spielständen mit Förderbändern steht an seinem Platz kostenlos eine Sammelstation, vorhandene Bänder führen ohne Umbau hinein.

**Folge:** Die Fabrik ist jetzt schneller als das Hochtragen. Der Pfeiler dauert beim Bot 3,2 statt 1,4 Stunden. Tempo und Kran kommen als Nächstes und setzen genau dort an.

**Geprüft:** 72 Regel-Tests, davon 4 neue (nehmen und ablegen, nie im Kreis, voller Tisch, alte Spielstände). Alle neun Browser-Läufe, der für die Förderbänder trägt jetzt vom Band über die Sammelstation bis zum Turm. Bilder aller vier Größen angesehen.

## v0.15.0 – Gießrinne und ein größerer Ofen (24.12.2026)

**Plan:** Tobias kam nicht dahinter, wie flüssiges Eisen vom Ofen in die Formen kommt. Das ging bisher nur mit der Kelle. Dazu war das Lager am Ofen klein, der Nachschub zu langsam für viele Formen, und es gab nichts mehr zu kaufen.

**Was** ([Bild](entwuerfe/v0.15.0-giessrinne.jpg))
- **Gießrinne** (Upgrades, Seite „Fabrik“, 70 Geld): eine gemauerte Rinne, in der flüssiges Eisen fließt. Man legt sie wie ein Band mit B, sie beginnt vorn an der Ofenöffnung. Formen direkt daneben füllen sich von allein. Ein Stück kostet 2 Geld und kommt beim Aufheben ganz zurück. Bis zu zwei Rinnen, beim Legen steht dabei, wie viele Formen sie füllen.
- **Lager am Ofen:** 12 kg je Sorte, mit Vorratskasten 30, mit Vorratsbunker 100. Den Füllstand sieht man am Kasten und liest ihn unten im Bild.
- **Mehr Nachschub:** Doppelte Greifer heben zwei Stücke auf einmal, Flotte Bänder fahren gut anderthalbmal so schnell.
- **Mehr Eisen:** Heißer Wind (4 s je Schmelze), Winderhitzer (3 s) und der Hochofen (8 Blöcke je Schmelze). Alle drei sieht man am Ofen. Formen gibt es jetzt bis zu 12.
- **Techbaum mit zwei Seiten:** „Handarbeit“ und „Fabrik“. Ein oranger Punkt zeigt, wo man sich etwas leisten kann.

**Geprüft:** 68 Regel-Tests, davon 5 neue (Rinne an allen vier Seiten eines gedrehten Ofens, nichts geht verloren, Speichern, Lager, Doppelgreifer, Hochofen). Alle neun Browser-Läufe mit Maus, Tastatur und Stift, der neue legt eine Rinne und lässt sie laufen. Bilder angesehen. Mit dem Stift gezogen wurde die Rinne nicht eigens, sie nutzt dieselbe Bedienung wie das Band.

## v0.14.1 – Kein Rauschen mehr beim Laufen (24.12.2026)

**Was**
- **Schritte:** Jeder Schritt wird nach 0,12 Sekunden weich ausgeblendet. Auf Treppe, Stegen und Brettern klingt er jetzt nach Holz.
- **Ofenfeuer:** nur noch tiefes Grollen ohne Zischen, leiser, und es zählt auch, wie hoch man steht.

**Warum**
- Tobias hörte beim Laufen ein leichtes Rauschen. Die Schritte von Kenney rauschen 0,6 bis 0,8 Sekunden nach, beim Laufen kommt aber alle 0,3 Sekunden ein neuer. So lagen immer zwei bis drei Nachklänge übereinander. Das Ofenfeuer besteht ganz aus Rauschen, war viel lauter als die Schritte und oben auf dem Turm genauso laut wie unten.

**Geprüft**
- Ton im Browser aufgenommen und mit v0.14.0 verglichen: Weit weg vom Ofen ist es zwischen den Schritten jetzt still (vorher ein durchgehendes Rauschen bei -63 dB), neben dem Ofen ist es rund 10 dB leiser. Anhören kann Claude es nicht, ob es wirklich weg ist, muss Tobias sagen.
- Auch das Bild verglichen: Der Boden flimmert in v0.14.0 nicht stärker als in v0.13.0.
- 63 Regel-Tests, 2 Browser-Läufe (Steuerung, Trainingspark).

## v0.14.0 – Bänder, kleine Maschinen und alles umbauen (24.12.2026)

**Plan (freigegeben, mit einem Wunsch von Tobias dazu):** Bänder docken gerade an festen Eingängen an und lassen sich Stück für Stück legen und teilweise abbauen. Rührmaschine und Walzmotor werden klein. Dazu kam: Alles auf der Baustelle soll sich umstellen lassen, mit sichtbarem Eingang und Ausgang.

**Was** ([Bild](entwuerfe/v0.14.0-baender-und-umbauen.jpg))
- **Feste Eingänge und Ausgänge** (`rein` und `raus` in `src/daten/baustelle.js`): Ofen mit zwei Öffnungen, Walzwerk links hinein und rechts heraus. Das letzte Bandstück ist eine Rampe hinauf zum Tisch. Holztafeln mit Pfeil liegen dauerhaft davor.
- **Stück für Stück:** Nach jedem Klick geht es am Ende des Bandes weiter, am Ziel ist es fertig, B beendet es vorher, Q nimmt das letzte Stück zurück. Ein langer Zug geht weiterhin.
- **Teilweise abbauen:** Q nimmt ein Band ab der Stelle weg, die man anschaut.
- **Kleine Maschinen** (`src/welt3d/maschinen.js`): der Walzmotor als stehender Kessel mit Riemen auf dem Walzwerk, die Rührmaschine mit langer Stange vorn am Ofen.
- **Alles umbauen** (`src/regeln/anlagen.js`, `src/welt3d/anlagen.js`): Ofen, Walzwerk, beide Haufen, Seilzug, beide Stände und der Trainingspark lassen sich mit Q aufnehmen, mit R in vier Richtungen drehen und neu hinstellen. Inhalt, Maschinen, Bodenflecken und Bohlenwege ziehen mit.
- Ofen und Walzwerk stehen am Anfang ein kleines Stück anders als bisher, damit ihre Eingänge genau im Raster der Bänder liegen.

**Warum**
- Bänder waren schwer zu platzieren und liefen schräg neben dem Walzwerk aus. Die Maschinen waren größer als das, was sie antreiben. Und wer seine Fabrik selbst ausrichten will, muss auch die großen Anlagen versetzen können.

**Alte Spielstände** ziehen beim Laden einmal um (`src/regeln/umzug.js`): Maschinen rücken an ihren neuen Platz, Greifarme am Walzwerk an den Ausgang, Bänder werden bis zum Eingang länger oder neu gelegt. Das kostet nichts. Passt etwas gar nicht mehr, liegt es im Lager, und ein Band gibt es als Geld zurück.

**Geprüft**
- 63 Regel-Tests. Neu: Andocken, Stück für Stück, teilweise abbauen, jede Anlage versetzen und drehen, eine ganz andere Aufstellung, Tafeln, Umzug alter Stände, kaputte Plätze im Spielstand. Der Test mit zufälligem Herumprobieren stellt jetzt auch Anlagen um.
- 8 Browser-Läufe, neu `umbau.cjs`. Der Stift-Lauf legt Stück für Stück und stellt den Ofen um. Bilder angesehen, dabei einen Absturz gefunden und behoben (Greifarm an einem Haufen). Der neue Lauf prüft das jetzt mit einer ganzen Fabrik.
- 40 zufällige alte Fabriken umgezogen: Erz und Träger laufen in allen weiter, Kohle in 38 von 39, Blöcke in 31 von 33. Verloren geht nichts.
- Bot: Automatisieren weiter nach 43 Minuten, höchstens 5,4 Minuten zwischen zwei Käufen (vorher 5,3), der Pfeiler steht nach 1,6 statt 1,8 Stunden. Stufe 4 und 5 der Walze kauft er jetzt im selben Gang. Der Tempo-Test verlangt deshalb nicht mehr, dass er auch einmal genau vier Träger trägt.

## v0.13.0 – Auf den Turm (24.12.2026)

**Plan (freigegeben, mit einer Änderung von Tobias):** Jeden Träger setzt man selbst ein. Eine Treppe wächst mit, man kann springen, abkürzen und herunterfallen. Der Seilzug nimmt nur noch Träger vom Förderband. Die Prämien werden angepasst. Tobias wollte die erste Treppe erst mit 112 statt mit 64 Trägern.

**Was** ([Bild](entwuerfe/v0.13.0-auf-den-turm.jpg))
- **Selbst einsetzen** (`src/regeln/einsetzen.js`): ein Klick in die weiße Struktur, der Träger rastet ein. Die Reihenfolge ist nur noch an derselben Ecke fest, sonst wählt man frei. Der Spielstand merkt sich, welche Teile schon sitzen.
- **Holzgerüst** (`src/daten/geruest.js`): 8 Ebenen mit Steg, Seil, Treppe und Brettern als Abkürzung. Drei Heuhaufen. Der Zaun steht dafür weiter außen.
- **Springen, Fallen, Landen** (`src/regeln/klettern.js`): Leertaste oder Knopf im Bild. Ein tiefer Sturz kostet 1 bis 3 Sekunden, dazu ein französischer Ausruf.
- **Prämien:** 28, 34, 44, 115, dann 120, zum Schluss 250 (vorher 20, 24, 28, 65, 70, 70, dann 75). Zusammen 2.956 statt 1.917 Geld.
- **Große Walzstraße:** kostet 65 statt 50. Sonst kämen Stufe 4 und 5 der Walze im selben Moment.

**Warum**
- Das Selberbauen steht im Vordergrund, und die Wege nach oben geben Stärke, Tempo und Sprungkraft einen Zweck. Weil die Wege länger sind, gibt es mehr Prämie.

**Alte Spielstände** laufen weiter. Treppe und Stege stehen gleich so hoch, wie schon gebaut ist. Stand etwas dort, wo jetzt Treppe oder Heu ist, liegt es im Lager und lässt sich mit Q aufstellen.

**Übergang bis v0.14.0:** Führt ein Förderband zum Seilzug, bauen die Maschinen den Turm noch allein weiter.

**Geprüft**
- 54 Regel-Tests. Neu: freie Wahl am Turm, jedes der 1.500 Teile ist erreichbar, Springen, alle Treppen, Sturz, Heu, Bretter, Spielstand.
- Alle 7 Browser-Läufe. Einer trägt den letzten Träger mit Tastatur und Maus zu Fuß über alle acht Treppen nach oben, einer setzt mit dem Stift ein und springt mit dem Knopf. Bilder angesehen.
- Bot: Automatisieren nach 43 Minuten (vorher 41), höchstens 5,3 Minuten zwischen zwei Käufen (vorher 4,7), ohne Training 47 und 7,9. Die erlaubte Grenze im Test steigt deshalb von 5,0 auf 5,5 Minuten, ohne Training von 6 auf 8,5.
- Mit dem ganzen Gerüst zeichnet das Spiel doppelt so viele Dreiecke wie am Anfang (334.000 statt 162.000). Ob es am Tablet flüssig bleibt, lässt sich hier nicht messen.

## v0.12.0 – Formen rasten in einer Linie ein (24.12.2026)

**Plan (freigegeben):** Formen richten sich beim Hinstellen an anderen Formen aus, mit gleichem Abstand und einer Hilfslinie am Boden. F schaltet auf freies Bauen um.

**Was** ([Bild](entwuerfe/v0.12.0-einrasten.jpg))
- **Einrasten** (`src/regeln/einrasten.js`): Vorrang hat eine Stelle, die in Reihe und Spalte passt. Dann kommt der Abstand, den es in der Reihe schon gibt, dann ein üblicher.
- **Hilfslinien:** Weiße Linien am Boden laufen durch alles, woran sich die Form ausrichtet.
- **F oder der Knopf im Bild:** schaltet um. Die Wahl steht im Spielstand.

**Warum**
- Das unsichtbare Raster war zu grob. Die allererste Form lag genau zwischen zwei Punkten, deshalb ließ sich seitlich nie etwas exakt an ihr ausrichten. Das Raster ist jetzt halb so grob, und sie liegt darauf.

**Alte Spielstände** laufen weiter, alles bleibt stehen. Mit Q aufnehmen und neu hinstellen, dann rastet es ein.

**Geprüft**
- 47 Regel-Tests (neu: Einrasten). Browser-Läufe zum Hinstellen mit Maus, Tastatur und Stift. Bild angesehen.

## v0.11.0 – Training ohne Stopp, höhere Prämien (24.12.2026)

**Plan (freigegeben, mit einer Änderung von Tobias):** Der Zeiger im Training läuft weiter, ein schmalerer Bereich bringt mehr XP. Ab 112 Trägern gibt es mehr Prämie. Das Fenster „Upgrades“ passt am Tablet ganz ins Bild und erklärt, was fürs Automatisieren fehlt. Tobias wollte die Stufen stärker steigern: Stärke 2 nach etwa 25, Stärke 3 nach etwa 32 Sekunden.

**Was** ([Bild](entwuerfe/v0.11.0-training-und-techbaum.jpg))
- **Training ohne Stopp:** Der Zeiger bleibt nie stehen, der nächste grüne Bereich ist sofort da. „+2 XP“ steigt nur kurz am Zeiger auf. Nach einem Fehler läuft er auch weiter, aber 0,6 Sekunden lang zählt kein Klick.
- **Mehr XP bei schmalerem Bereich:** 2, 2, 2, 3, 3, 4, 4, dann immer 5. Wie viel er bringt, steht im grünen Bereich. Nach einem Fehler wieder breit und 2.
- **XP je Stufe:** 80, 105, 140, 180 (vorher 30, 45, 70, 90). Wer etwa neun von zehn Mal trifft, braucht 25, 32, 41 und 52 Sekunden, also je Stufe rund 1,3-mal so lang.
- **Prämien:** ab dem 4. Abschnitt 65, 70, 70, dann 75 (vorher 34, 40, 46, dann 50). Die späteren steigen leicht mit. Zusammen 1.917 statt 1.567 Geld.
- **Fenster „Upgrades“:** Ist wenig Höhe da, stehen Bild und Preis nebeneinander. So sind alle vier Reihen ohne Rollen zu sehen.
- **Hinweis bei gesperrten Maschinen:** nennt jetzt die Große Walzstraße. Sie ist das Einzige, was man dafür braucht.

**Warum**
- Das Anhalten nach jedem Treffer hat gebremst. Und zwischen 20 und 45 Minuten musste man für jeden Kauf lange sammeln.

**Alte Spielstände** laufen weiter, Stärke und XP bleiben. Der Balken wirkt nur kürzer, weil jede Stufe jetzt mehr braucht.

**Geprüft**
- 46 Regel-Tests (neu: Der Zeiger bleibt nie stehen) und alle 7 Browser-Läufe. Der Techbaum wird jetzt auch bei 1206 × 550, 1280 × 600 und 1280 × 660 geprüft. Bilder angesehen.
- Dauer der Stufen mit nachgeahmten Spielern gemessen: normal geübt 23, 30, 39, 49 Sekunden, etwas ungenauer 28, 36, 49, 61. Wer immer trifft: 16, 21, 27, 31. Wildes Drücken dauert mehr als viermal so lang wie normales Zielen.
- Bot: Automatisieren nach 41 Minuten (vorher 51), Pfeiler nach 1,8 Stunden (vorher 1,9), höchstens 4,7 Minuten zwischen zwei Käufen. Nach den Prämien bei 112, 160, 208, 280 und 342 Trägern kauft er jedes Mal gleich zwei oder drei Sachen. Ohne Training: 42 Minuten.

## v0.10.0 – Trainingspark (24.12.2026)

**Plan (freigegeben, mit Änderungen von Tobias):** Am Anfang trägt man ein Eisen. Im Trainingspark stemmt man Hanteln, jede Stufe Stärke erlaubt eins mehr, bis 5. Nur Treffer geben XP. Das Training ist freiwillig. Tempo und Sprungkraft kommen später.

**Was** ([Bild](entwuerfe/v0.10.0-trainingspark.jpg))
- **Tragen nach Stärke:** gilt für Blöcke und Träger. Vorher durfte man von Anfang an bis zu 5 tragen, das war seit v0.5.0 so eingestellt.
- **Hantel stemmen** (`src/regeln/training.js`): Zeiger, grüner Bereich, 2 XP je Treffer, daneben nichts. 30, 45, 70 und 90 XP für die Stufen 2 bis 5.
- **Trainingspark** (`src/welt3d/park.js`) vorn rechts bei den Händlern. Man sieht die Hantel in den eigenen Händen, bei einem Treffer geht sie hoch, daneben wackelt sie. Mit jeder Stufe werden die Kugeln dicker.
- **Hinweise:** „1 von 3 Trägern nehmen“, „Mehr als 1 Block kannst du nicht tragen. Training macht dich stärker“. Beim ersten Mal zeigt das Spiel einmal den Weg zum Park. Stärke und XP stehen auch im Menü.
- **Preise:** Druckluftbohrer 26 (vorher 28), Riesenofen 42 (vorher 46). Sonst wären die Pausen davor mit dem Training länger als 5 Minuten.

**Anders als im Plan**
- **Das Automatisieren** öffnet sich, wenn zum ersten Mal 5 fertige Träger auf dem Walztisch liegen, nicht mehr beim Abgeben von 5 Trägern. Sonst wäre das Training doch Pflicht gewesen.

**Nebenbei behoben**
- Startete man mit der Maus und tippte danach mit dem Stift, blieb „E“ gedrückt und das nächste Antippen eines Knopfes ging verloren.

**Alte Spielstände** laufen weiter. Wer schon automatisieren darf, hat gleich Stärke 5, alle anderen fangen mit 1 an. Stand etwas dort, wo jetzt der Park ist, kommen Formen und Maschinen ins Lager, Förderbänder werden zu Geld.

**Geprüft**
- 45 Regel-Tests, davon 10 neue zum Training. Alle 7 Browser-Läufe, neu ist einer für den Park mit Tastatur und Stift. Neue Szenen als Bild angesehen.
- Bot mit Training: Automatisieren nach 51 Minuten (vorher 48), Pfeiler nach 1,9 Stunden, höchstens 4,7 Minuten zwischen zwei Käufen. Ohne Training: etwa 50 Minuten, höchstens 5,1 Minuten. Bis zum Automatisieren spart das Training dem Bot also keine Zeit, es gleicht die Zeit im Park nur aus. Mit Denkpausen wie bei einem Menschen war er mit Training gut 2 Minuten schneller (67 statt 70).
- Wie schwer das Treffen für einen Menschen ist, muss Tobias ausprobieren. Der Bot trifft immer.

## v0.9.1 – Alles festgehalten für den nächsten Chat (24.12.2026, nur Doku)

**Was**
- Bild zu v0.9.0 im Ordner `entwuerfe/` abgelegt.
- Tipps für zuverlässige Browser-Tests in `tests/README.md`.
- README: was Tobias als Nächstes ausprobiert und womit der nächste Chat beginnt.

**Warum**
- Tobias macht in einem neuen Chat weiter. Alles dafür Nötige soll im Repo stehen.

**Geprüft**
- Am Spiel wurde nichts geändert, nur die Versionsnummer. Test auf Dateien und Lizenzen grün.

## v0.9.0 – Verständlicher spielen und automatisieren (24.12.2026)

**Plan (freigegeben):** Ofen und Walze kosten mehr, das Spiel erklärt das Tragen. Beim Automatisieren sind Freischalten und Kaufen getrennt, Bänder bezahlt man beim Ziehen, Pfeile zeigen Eingang und Ausgang, angesetzte Bänder verbinden sich sauber, und Hinweise sagen, was fehlt. Spielstände laufen weiter.

**Was: Anfangsphase**
- **Preise:** Ofen 20, 28, 36, 46 (vorher 15, 22, 28, 36). Walze 22, 30, 40, 50 (vorher 18, 26, 34, 42).
- **Tragen:** „1 von 5 Blöcken“ unten links, „Noch einen Block dazunehmen“ an der nächsten Form, „Tisch voll: 1 von 1“ am Walzwerk.

**Was: Automatisieren** ([Bild](entwuerfe/v0.9.0-automatisieren.jpg))
- **Freischalten und Kaufen getrennt.** Das „Förderband“ im Techbaum kostet 30 statt 65, dafür ist nichts mehr dabei. Die Meldung danach sagt, wo es Greifarme gibt. Der erste Greifarm kostet 28, jeder weitere 4 mehr.
- **Bandstücke** kosten 1 Geld, bezahlt wird beim Ziehen. Der Preis steht dabei, fehlt Geld, steht da wie viel. Aufheben gibt alles zurück. Die Pakete mit 10 Stück beim Händler entfallen.
- **Pfeile am Boden** (`src/regeln/anschluss.js`, `src/welt3d/wegweiser.js`): grün für hinein, orange für heraus, mit kleinem Schild. Hat ein Greifarm noch kein Band, zeigt der Pfeil genau dorthin. Beim Ziehen bleibt nur das Ziel stehen, zu dem die Ware passt. Beim Hinstellen steht dabei, was der Greifarm dort nimmt.
- **Angesetzte Bänder** werden zu einer Strecke: Kurve statt Knick, Waren fahren ohne Sprung hinüber. Mündet ein Band seitlich ein, ist der Rand dort offen. Das Ende eines Bandes fängt den Anfang des nächsten.
- **Schilder**, wenn etwas fehlt: „Hier fehlt ein Greifarm“ und „Das Band muss bis zum Seilzug führen“. Am Ofen: „Flüssiges Eisen geht nur mit der Kelle“.
- **Walzmotor** und sein Bauplan kosten je 80 (vorher 90 und 85), sonst wäre die Pause davor länger als 5 Minuten.

**Anders als im Plan**
- Der Hinweis „Zieh ein Band“ kommt erst ab 6 Geld. Im Test stand er schon da, als das Geld für das Band noch nicht reichte.

**Alte Spielstände** laufen weiter. Übrige Bandstücke werden beim Laden zu Geld, ein Greifarm, der beim Freischalten dabei war, bleibt.

**Geprüft**
- 35 Regel-Tests, davon 3 neue (alte Spielstände, Tragen, Pfeile). Alle 6 Browser-Läufe. Neue Szenen als Bild angesehen.
- Bot: Automatisieren nach 48 Minuten (vorher 44), Pfeiler nach 1,9 Stunden, höchstens 5,0 Minuten zwischen zwei Käufen.

## v0.8.0 – Grafik aus der Nähe (24.12.2026)

**Plan (freigegeben):** Holz sieht aus wie Holz, Ziegel wie Ziegel, Eisen wie Eisen. Dazu ein Boden mit Spuren, wärmeres Licht, sichtbare Glut, bessere Modelle an den Stationen, eine eigene Schrift und ein Schalter im Menü. Regeln und Preise bleiben gleich.

**Was** ([Vorher-Nachher-Bild](entwuerfe/v0.8.0-vorher-nachher.jpg))
- **Material:** Holz hat Maserung und Bretterfugen, Ziegel haben Fugen und Ruß, Eisen hat Nieten, Flecken und Rost, Stein ist rau. Kanten wirken rund und abgewetzt. Das berechnet die Grafikkarte, es gibt keine Bilddateien dafür (`src/welt3d/stoffe.js`).
- **Runde Teile** wie Schornsteine, Räder, Eimer und Stiele sind jetzt wirklich rund schattiert statt eckig.
- **Boden:** Sand mit Körnung und Kieseln, Wagenspuren, Fußspuren, Bohlenwege zwischen den Stationen, Asche am Ofen, Kohlenstaub und rote Erde an den Haufen, lose Steine. Weiche Schatten unter allem, was steht.
- **Licht:** wärmere Sonne, kräftigere Schatten. Im Ofen züngeln Flammen über einem Glutbett. Ofen, heiße Formen und Walzwerk werfen einen Lichtschein.
- **Neue Modelle:** Ofen mit gemauertem Bogen, Eckeisen und Rinne. Walzwerk mit Rollgang, Lagern, Spindeln und eigenen Zahnrädern. Formen mit Formsand und Abdruck. Seilzug mit gewickeltem Seil. Hände mit runden Fingern.
- **Balken** über dem Ofen verschwindet aus der Nähe, dort steht die Zeit ohnehin unten im Bild. Die Balken über den Formen sind aus der Nähe kleiner.
- **Schrift:** „Zilla Slab“ (frei nutzbar, OFL) liegt bei. Überschriften sehen jetzt auf jedem Gerät gleich aus.
- **Menü:** Schalter „Feine Oberflächen“.

**Anders als im Plan**
- Das Zahnrad von Kenney ist durch ein eigenes ersetzt, weil es kein passendes Material annehmen konnte. Es liegt nicht mehr in `assets/`.
- Der Vorversuch (Patch) ist entfernt, weil der Code jetzt im Spiel steckt.

**Browser-Tests laufen stabil.** Ursache der Zeitüberschreitungen war die gefangene Maus: Der ferngesteuerte Browser schickt sich dabei endlos selbst Bewegungen und schafft statt 60 nur 2 Bilder je Sekunde. Mit einem echten Browser hat das nichts zu tun. Die Tests bilden das Fangen jetzt nach, das echte Fangen prüft `steuerung.cjs` einmal extra. Alle zusammen brauchen damit gut eine Minute statt bis zu zwei.

**Geprüft**
- 32 Regel-Tests, alle 6 Browser-Läufe, 35 Szenen als Bild angesehen, Schalter an und aus ohne Fehler.
- Zeit je Bild auf einem Rechner ohne Grafikkarte, im Schnitt über fünf Stellen: 85 Millisekunden vorher, 122 bis 131 jetzt, 104 mit ausgeschaltetem Schalter. Mit Grafikkarte nicht gemessen. Ob es auf dem Tablet flüssig bleibt, muss Tobias ausprobieren.

## v0.7.1 – Plan für v0.8.0 und v0.9.0 (24.12.2026, nur Doku)

**Was**
- Rückmeldung zu v0.6.0 und v0.7.0 festgehalten.
- Plan für die nächsten beiden Versionen ausgearbeitet, Trainingspark wieder aufgenommen.
- Vergleichsbild und Vorversuch zur Grafik im Ordner `entwuerfe/` abgelegt (der Vorversuch ist seit v0.8.0 im Spiel).

**Warum**
- Tobias macht in einem neuen Chat weiter. Alles dafür Nötige soll im Repo stehen.

**Geprüft**
- Grafik und Preise in Kopien ausprobiert und gemessen. Am Spiel wurde nichts geändert.
- 32 Regel-Tests. Der Browser-Durchlauf bis zum ersten Träger lief dreimal in die Zeitgrenze und danach durch, zeitgleich mit v0.6.0 und gleich schnell (25 und 26 Sekunden). Ursache siehe Plan für v0.8.0.

## v0.7.0 – Bauabschnitte mit Prämie (24.12.2026)

**Plan (freigegeben):** Der Pfeiler wird in Abschnitte geteilt. Ein fertiger Abschnitt bringt auf einen Schlag so viel Geld, dass man sich gleich das nächste Werkzeug kaufen kann. Preise neu messen, die Anfangsphase bleibt bei 45 bis 60 Minuten. Das Geld je Träger ändert sich nicht.

**Was**
- **25 Bauabschnitte** aus sichtbaren Bauteilen: Füße, Eckstiele, Kreuze, Kränze. Die ersten sind klein (16 und 24 Träger), später sind es bis zu 100.
- **Prämien** von 20 bis 200 Geld, zusammen 1.567. Mit den 1.500 für die Träger bringt der Pfeiler jetzt 3.067 Geld.
- **Am Turm** sieht man blass, was vom Abschnitt noch fehlt. Ist er fertig, leuchtet er golden auf, es läutet, und Schnipsel in Blau, Weiß und Rot fliegen, auch direkt am Seilzug.
- **Oben links** stehen Name und Fortschritt des Abschnitts, die Prämie und klein der ganze Pfeiler. In schmalen Fenstern rutscht der Kasten unter das Geld.
- **Meldungen** kommen nacheinander. Wird mit den ersten 5 Trägern zugleich ein Abschnitt fertig, sieht man beide.
- **Preise** angehoben, weil mehr Geld hereinkommt. Nur der Fäustel kostet weiter 3, ein Paket Bandstücke weiter 10. In der Anfangsphase kosten alle Käufe zusammen 442 statt 257.
- Das Menü zählt die fertigen Abschnitte mit.

**Anders als im Plan**
- Erst waren es 21 Abschnitte. In der Mitte lagen damit beim Bot bis zu 7 Minuten zwischen zwei Käufen. Deshalb sind die Abschnitte dort kleiner und ihre Prämien auch.

**Warum**
- Bisher kam das Geld ganz gleichmäßig. Jetzt gibt es ein nahes Ziel, einen großen Moment und danach sofort besseres Gerät.

**Geprüft**
- 32 Regel-Tests, davon 2 neue: Die Abschnitte sind lückenlos, jede Prämie kommt genau einmal, auch nach dem Laden und wenn man über die Grenze hinaus abgibt. Der Test für das Tempo prüft zusätzlich, dass man sich nach jeder Prämie der Anfangsphase sofort etwas leisten kann.
- Bot mit zwei Kaufweisen: Automatisieren in beiden Fällen nach 44 Minuten, längste Pause 4,6 und 4,9 Minuten, Pfeiler fertig nach 2 Stunden (vorher 2,1).
- Alle 6 Browser-Läufe. Bilder vom Moment der Prämie, der Vorschau am Turm, den Händlern und dem fertigen Pfeiler angesehen. Die Anzeige bei vier Fensterbreiten auf zu lange Namen und Überlappung geprüft.
- Spielstände aus v0.5.0 und v0.6.0 laufen weiter. Prämien für schon fertige Abschnitte gibt es nicht nachträglich.

## v0.6.0 – Ich-Perspektive (24.12.2026)

**Plan (freigegeben):** Man sieht mit den Augen der Figur, die Ansicht von hinten fällt weg. Hände, Werkzeug und Getragenes sind im Bild. Ein Punkt in der Mitte zeigt, was man bedient. Preise, Zeiten und Wege bleiben gleich.

**Was**
- **Ansicht:** Augenhöhe der Figur, Umsehen in alle Richtungen bis fast senkrecht nach oben und unten. Der Abstand per Mausrad ist weg. Auf dem Startbild sieht man die Baustelle weiter von außen.
- **Hände:** Handschuhe mit Werkzeug rechts, Brocken, Korb oder Eimer links und sichtbar gefüllt. Die Schubkarre schiebt man vor sich her, die Kelle hält man mit beiden Händen, Blöcke trägt man vor dem Bauch, Träger auf der Schulter. Beim Walzen drehen beide Hände an einer Kurbel. Beim Wechseln gehen die Hände kurz nach unten.
- **Eigener Schatten** am Boden, mit dem, was man trägt.
- **Zielen:** Bedient wird, worauf man schaut. Der Punkt wird zum Ring, sobald man etwas tun kann, und der Ring füllt sich beim Schlagen und Walzen. Man muss nicht genau treffen: Schaut man nur ungefähr hin, zählt die Station, an der es etwas zu tun gibt.
- **Losschlagen:** Brocken und Staub kommen dort heraus, wo man hinschaut, dazu ein kleiner Ruck im Bild.
- **Hinstellen und Förderbänder:** immer dort, wo man hinschaut. Ein Band zieht man lang, indem man zum Ziel schaut.
- **Stift:** Eine Station antippen bedient genau diese. Bänder zeichnet man weiter direkt auf den Boden.
- **Menü:** „Sichtfeld“ (50 bis 90 Grad, am Anfang 65) und „Wippen beim Gehen“. Wer am Gerät weniger Bewegung eingestellt hat, bei dem ist das Wippen von Anfang an aus.
- **Pfeil:** Kommt man dem Ziel näher, rückt er auf Augenhöhe. Schaut man es an, verschwindet er.

**Anders als im Plan**
- Die Hände werden über die Welt gezeichnet. So steckt das Werkzeug nie im Haufen oder in einer Wand.
- Beim Hinstellen und Verlegen sind die Hände ausgeblendet, damit man den Boden sieht.

**Warum**
- Man ist mehr im Spiel. Ofen, Haufen und vor allem der Turm wirken deutlich größer.

**Geprüft**
- 30 Regel-Tests, davon 4 neue zum Zielen. Einer geht von allen Seiten an jede Station und prüft, dass Davorstehen und Hinsehen genügt.
- Alle 6 Browser-Läufe mit Maus, Tastatur und Stift, angepasst an das Zielen. Der erste und der letzte Träger wurden in der neuen Ansicht komplett durchgespielt.
- Über 30 Bilder angesehen: jedes Werkzeug, jeder Behälter, jeder Arbeitsschritt, Turm, Händler, Hinstellen, Bänder.
- Die Spielregeln sind unverändert, damit auch die Dauer: Der Bot automatisiert weiter nach 44 bis 46 Minuten.

## v0.5.1 – Entscheidung für die Ich-Perspektive (24.12.2026, nur Doku)

**Was**
- Rückmeldung zu v0.5.0 festgehalten, Ausblick neu geordnet: erst Ich-Perspektive, dann Grafik, dann Bauabschnitte mit Prämie, danach das Automatisieren.

**Warum**
- Aus der Ich-Perspektive ist man näher am Geschehen. Erst wenn feststeht, wie nah man an den Teilen steht, lohnt es sich, sie schöner zu machen.

**Geprüft**
- Ich-Perspektive in einer Kopie grob ausprobiert und auf Bildern angesehen. Haufen, Ofen und vor allem der Turm wirken viel größer. Zwei Dinge sind aufgefallen: Träger vor dem Bauch verdecken das halbe Bild, deshalb kommen sie auf die Schulter. Und glatte Flächen fallen aus der Nähe stärker auf.
- „Put Out The Sun“ angesehen (Dezember 2026, Ich-Perspektive). Jeder fertige Abschnitt bringt dort eine Prämie, und acht Wassergeräte lösen einander ab. Gelobt wird der Aufstieg vom Spucken zu riesigen Geräten. Kritisiert wird, dass manche teuren Geräte weniger bringen als billige und dass es später eintönig wird.
- Am Spiel wurde nichts geändert.

## v0.5.0 – Die neue Anfangsphase (24.12.2026)

**Plan (freigegeben):** Der Anfang ist zäh, und jedes neue Werkzeug macht ihn spürbar leichter. Danach kommen Formen, Ofen und Walze, erst dann wird automatisiert. Das soll 45 bis 60 Minuten dauern. Aus 1 Geld je Gang werden Schritt für Schritt 5.

**Was**
- **Losschlagen:** Erz und Kohle bricht man mit Klicken los, ein Klick ist ein Schlag. Brocken fliegen, ein Balken mit einem Feld je Schlag zeigt den Fortschritt. Die Figur hat das passende Werkzeug in der Hand, sonst auf dem Rücken. Besseres klingt schwerer und bricht größere Stücke.
- **Werkzeug:** Fäustel, Spitzhacke, Stahlhacke und Druckluftbohrer (5, 3, 2 und 1 Schläge für 1 kg statt 10). Korb, Eimer und Schubkarre (2, 3 und 5 kg). Sie stehen beim Schlagen neben der Figur und füllen sich sichtbar.
- **Formen, Ofen und Walze** wachsen in kleinen Schritten von 1 bis 5. Jede Stufe von Ofen und Walze sieht man auf der Baustelle.
- **Walzen:** Ein Klick legt alle Blöcke auf den Tisch, E halten walzt so viele, wie die Walze schafft.
- **Tragen:** Blöcke und Träger trägt man so viele, wie fertig sind, höchstens 5. „Mehr Formen“, „Zu zweit statt einzeln“ und „Schweres Werkzeug“ sind weg.
- **Automatisieren** öffnet sich, sobald man zum ersten Mal 5 Träger auf einmal abgibt. Schnelleres Abkühlen und Walzen gibt es auch erst dann. Greifarme schlagen selbst los.
- **Anzeigen:** „2 von 3 kg“, kurze Meldung nach jedem Kauf, Händler für Werkzeuge mit drei Regalbrettern.
- Abkühlen dauert 5 statt 10 Sekunden. Alte Spielstände beginnen von vorn, das Startbild sagt es.

**Anders als im Plan**
- Auf den Walztisch passen nur so viele fertige Träger, wie die Walze auf einmal schafft. Sonst könnte man dort 5 sammeln und das Automatisieren nach wenigen Minuten öffnen.
- Mit dieser Regel dauerte es beim Bot über 53 Minuten. Weil ein Mensch länger braucht, sind die Preise bis auf Fäustel und Spitzhacke um 10 bis 20 % niedriger.
- Aus der Stahlspitzhacke wurde die Stahlhacke, damit der Name ins Regal passt.

**Warum**
- Werkzeug lohnte sich bisher nicht, weil man am Anfang nur auf die Form wartete und bald automatisieren konnte.

**Geprüft**
- 26 Tests ohne Grafik, neu dabei: Schläge zählen, Halten schlägt nicht, Platz auf dem Tisch, Meilenstein, Formen von 5 auf 8, alte Spielstände. Der Tempo-Test hält fest, dass der Meilenstein beim Bot zwischen 40 und 55 Minuten liegt.
- Gemessen: erster Kauf nach 1,5 Minuten, Automatisieren nach 44, dabei nie mehr als 2,8 Minuten bis zum nächsten Kauf. Wer zuerst nur Werkzeug kauft, braucht 46. Pfeiler fertig nach 2,1 Stunden.
- 6 Browser-Tests mit Maus, Tastatur und Stift, dazu Bilder aller Werkzeuge, Stufen und Fenster angesehen.

## v0.4.4 – Losschlagen nur mit Klicken (24.12.2026, nur Doku)

- Im Plan für v0.5.0 festgelegt: Ein Klick ist ein Schlag, Halten schlägt nicht weiter. Dazu geklärt, was aus den alten Upgrades und den Greifarmen wird.
- Geprüft: Der Anfang bleibt auch bei sehr schnellem Klicken zäh genug. Am Spiel wurde nichts geändert.

## v0.4.3 – Der Hebel für den Anfang (24.12.2026, nur Doku)

**Was**
- Plan für v0.5.0 überarbeitet: Losschlagen statt weiter Wege, keine Stärke.

**Warum**
- Der Anfang soll zäh sein und durch Werkzeug spürbar leichter werden. Stärke lohnt sich bei den kurzen Wegen nicht.

**Geprüft**
- Beides mit dem Bot in einer Kopie durchgespielt. Am Spiel selbst wurde nichts geändert.

## v0.4.2 – Rückmeldung, Vergleich mit „Moon Sweepers“ und neuer Plan (23.12.2026, nur Doku)

**Was**
- Rückmeldung zum ersten Plan für v0.5.0 festgehalten und den Plan neu geschrieben. Der alte Plan steht noch in der Fassung von v0.4.1.
- „Moon Sweepers“ als zweites Vergleichsspiel in `docs/SPIEL.md` aufgenommen.

**Warum**
- Die Anfangsphase soll zuerst über Werkzeug laufen, bevor man etwas automatisiert.

**Geprüft**
- Reihenfolge, Zeiten und Preise mit dem Bot in einer Kopie durchgespielt. Ein Probebild mit vielen weiteren Modellen aus dem Lager angesehen. Am Spiel selbst wurde nichts geändert.

## v0.4.1 – Rückmeldung zu v0.4.0, Bestandsaufnahme und Plan für v0.5.0 (23.12.2026, nur Doku)

**Was**
- Rückmeldung nach dem Spielen festgehalten, das Spiel durchgemessen und den Plan für v0.5.0 aufgeschrieben.

**Warum**
- Vor neuen Funktionen soll die Grundlage stimmen (Entscheidung Nr. 64).

**Geprüft**
- Nutzen aller Käufe mit dem Bot gemessen, das Aufteilen in einer Kopie ausprobiert, die unschöne Ecke im Bild nachgestellt. Am Spiel selbst wurde nichts geändert.

## v0.4.0 – Käufe, die man versteht, und die ersten Förderbänder (23.12.2026)

**Plan**
- Teil 1 aus der Rückmeldung: Man soll vor dem Kauf verstehen, was man bekommt, und jeder frühe Kauf soll sich lohnen. Teil 2: Förderbänder und Greifarme, bis am Ende nur noch das Gießen Handarbeit ist.

**Was**
- **Nur noch die Walze halten.** Alles andere ist ein Klick, auch das Herauslassen des Eisens.
- **Erklärung vor dem Kauf:** Antippen zeigt, was es ist, vorher und nachher mit Zahlen, bei welchen Arbeitsschritten es hilft und was danach möglich wird. Gekauft wird mit einem eigenen Knopf.
- **„Zu zweit statt einzeln“ wirkt sofort:** Kelle, Zange, Walze und Gurt schaffen damit je 2 Stück, mit „Schweres Werkzeug“ je 3. Die sechs einzelnen Werkzeuge dafür gibt es nicht mehr. Wer sie hatte, bekommt das Geld beim Laden zurück.
- **Neue Reihenfolge:** Die zweite Form ist mit 12 Geld der erste Kauf. Abkühlen dauert am Anfang 10 statt 12 Sekunden.
- **Förderband:** im Techbaum freischalten, mit B langziehen, um Hindernisse läuft es von allein herum. Umlegen kostet nichts. Mit dem Stift zeichnet man es direkt auf den Boden.
- **Greifarm:** ein kleiner Schwenkkran, der Erz, Kohle, Blöcke oder Träger auf ein Band oder direkt in die nächste Station hebt.

**Anders als im ersten Plan**
- Der Händler sagt nicht, was gerade bremst, und markiert nichts. Auch der Hinweis oben nennt keinen bestimmten Kauf mehr. Das nimmt sonst die eigene Spielweise weg.
- Bänder zieht man lang, statt Anfang und Ende anzuklicken. Zwei kurze Klicks gehen trotzdem.

**Unterwegs gefunden**
- Die Hinweise schickten einen manchmal unnötig hin und her. Jetzt kommt zuerst dran, was am nächsten liegt.
- Beim Loslassen sprang das Bandende kurz vor die Figur. Behoben, bevor es live ging.
- Der Test-Bot blieb zwischen eng stehenden Formen hängen. Behoben, außerdem meldet er Stillstand jetzt sofort.

**Geprüft**
- 25 Tests ohne Grafik, darunter neu: Jeder der ersten Käufe macht die Arbeit messbar schneller (17,0 → 14,2 → 12,6 → 11,3 → 9,5 → 8,8 Sekunden je Träger), Bänder um Hindernisse, volle Bänder, Greifarme an allen Stationen, alter Spielstand mit Rückerstattung, keine Sackgassen auch mit Bändern.
- 6 Durchläufe im echten Browser: erster und letzter Träger, Maus und Menü, Stift, beide Händler, Förderband ziehen.
- Neue Bilder angesehen: Fenster der Händler, Band ziehen, Ecken, Greifarm, ausgebaute Fabrik.

**Nicht geprüft**
- Echtes Tablet und echte Grafikkarte, vor allem wie sich das Langziehen mit einer echten Maus anfühlt.
- Bleibt die Handarbeit am Anfang spannend genug? Das zeigt erst das Spielen, danach folgt die Bestandsaufnahme.

## v0.3.1 – Rückmeldung zu v0.3.0 und Plan für v0.4.0 (23.12.2026, nur Doku)

**Was**
- Rückmeldung nach dem Spielen festgehalten, Plan für v0.4.0 aufgeschrieben.

**Warum**
- Der erste Kauf war nicht verständlich und brachte nichts. Das Spiel empfahl zuerst die Schaufel, obwohl sie allein nicht hilft.

**Geprüft**
- Nutzen der ersten Käufe mit dem Bot gemessen und Änderungen in einer Kopie ausprobiert. Dabei fiel auf, dass der Bot in der Lücke zwischen zwei Formen hängen bleiben kann. Das wird mit v0.4.0 behoben und betrifft nur den Test, nicht das Spiel.

## v0.3.0 – Händler, Techbaum und der erste Pfeiler (23.12.2026)

**Plan**
- Das Geld bekommt einen Sinn, und die Produktion wächst Schritt für Schritt. Dazu klicken statt halten, zwei Händler, Techbaum, selbst hinstellen, zwei Maschinen und ein Pfeiler in endgültiger Größe.

**Was**
- **Klicken statt halten:** Ein Klick löst genau einen Handgriff aus, mit E, linker Maustaste oder Antippen. Halten nur beim Herauslassen und Walzen. Der Ofen arbeitet nach dem Start 5 Sekunden allein.
- **Händler für Werkzeuge und Maschinen:** Schaufel, Eimer, größere Kellen, Blockzangen, Tragegurte, bis zu 8 Formen, Rührmaschine und Walzmotor.
- **Händlerin für Upgrades:** Techbaum mit vier Spalten und 12 Stufen.
- **Selbst hinstellen und umstellen** mit Umriss in Grün oder Rot, auch direkt nach dem Kauf.
- **Erster Pfeiler** mit 1.500 Trägern, ein Seilzug zieht die Träger hoch. Größere Umgebung mit Platz für den ganzen Turm, die Seine liegt jetzt weiter hinten.
- Die Kamera kann nach oben schauen und weiter weg.
- Spielstände aus v0.2.0 laufen weiter.

**Warum so**
- Mehr Erz und mehr Formen allein brachten im Rechenmodell wenig, weil man danach vor allem läuft. Kelle, Zange und Gurt für mehrere Stück lösen das.
- Die Preise liegen unter dem Plan (8 bis 60 statt 15 bis 100). Mit den ersten Preisen lagen am Ende bis zu 11 Minuten zwischen zwei Käufen.
- Zeigt man beim Hinstellen auf etwas Hohes, bleibt der Umriss davor stehen. Sonst verschwand er nach dem Kauf hinter dem Stand.

**Geprüft**
- 20 Tests ohne Grafik, darunter: Ein Bot kauft alles und baut den ganzen Pfeiler, keine Sackgassen bei 30 zufälligen Spielverläufen mit Kaufen und Umstellen, alter Spielstand, Bauplan ohne doppelte oder schwebende Teile.
- 5 Durchläufe im echten Browser: erster und letzter Träger, Maus und Menü, Tablet-Größe mit Stift, beide Händler mit Hinstellen und Umstellen.
- Bilder von 15 Szenen angesehen.
- Rechenzeit: Das Spiel braucht je Bild etwa 0,5 ms für alles außer dem Zeichnen.

**Nicht geprüft**
- Echtes Tablet und echte Grafikkarte. Mit fertigem Pfeiler zeichnet das Spiel etwa 200.000 Dreiecke je Bild. Ob es damit am Tablet flüssig bleibt, zeigt erst das Ausprobieren.

## v0.2.1 – Rückmeldung zu v0.2.0 und Plan für v0.3.0 (23.12.2026, nur Doku)

**Was**
- Rückmeldung nach dem ersten Spielen festgehalten, Plan für v0.3.0 aufgeschrieben.

**Warum**
- Die Händler sind der nächste große Schritt, und das Halten der Taste war der einzige Kritikpunkt.

**Geprüft**
- Tempo und Preise mit einem Rechenmodell überschlagen. Es trifft den gemessenen Wert aus v0.2.0 (4,7 zu 4,75 Minuten für 10 Träger).

## v0.2.0 – die erste spielbare Version (23.12.2026)

**Plan**
- Der Kreislauf der Handarbeit ist spielbar: holen, rühren, gießen, abkühlen, walzen, tragen, platzieren, Geld. Noch ohne Händler, Maschinen, Arbeiter, Training und ganzen Turm.

**Was**
- Baustelle an der Seine mit zwei Haufen, Ofen, Form, Walzwerk und dem ersten Turmfuß als Probestück mit 64 Trägern.
- Figur läuft, trägt und arbeitet. Funken, Rauch und glühendes Eisen, das in der Form sichtbar abkühlt.
- Steuerung mit Tastatur und Maus, dazu Ziehen mit dem Stift, Pfeiltasten und Plus/Minus für das Tablet.
- Startbild und Menü mit Pause, Lautstärke, Schatten, Tempo beim Umsehen, Vollbild, Speichern und „Von vorn beginnen“ mit Rückfrage.
- Hinweis auf den nächsten Schritt, Pfeil am Ziel und am Bildrand. Geräusche. Automatisches Speichern alle 10 Sekunden und nach jedem Träger.
- Zeiten in Sekunden: aufnehmen 1, einwerfen 0,4, rühren 5, Kelle füllen 1, gießen 1, abkühlen 12, walzen 4, platzieren 4.

**Warum so**
- Die volle Kelle gibt es nur, wenn eine Form frei ist. Sonst könnte man sich festspielen.
- Beim Loslassen läuft der Balken langsam zurück, damit ein kurzer Aussetzer nicht alles kostet.
- Hinter jeder Programmdatei steht die Versionsnummer, damit der Browser nach einem Update nicht alte und neue Dateien mischt.

**Geprüft**
- 14 Tests ohne Grafik, darunter: 10 Träger in knapp 5 Minuten, der ganze Fuß lässt sich zu Ende bauen, keine Sackgassen bei 40 zufälligen Spielverläufen, kaputte Spielstände.
- 4 Durchläufe im echten Browser: erster und letzter Träger mit Tastatur, Maus und Menü, Tablet-Größe mit Stift und Finger, Neuladen mit Spielstand.
- Bilder aller Arbeitsschritte angesehen.

**Nicht geprüft**
- Echtes Tablet und echte Grafikkarte: Der Testrechner hat beides nicht. Die Bewegung der gefangenen Maus kam im Test aus nachgestellten Werten. Ob sich alles flüssig anfühlt, zeigt erst das Ausprobieren.

## v0.1.2 – Vergleichsspiel, Turmgröße, Rückmeldungen (23.12.2026, nur Doku)

**Was**
- Rückmeldungen im Archiv zusammengefasst statt wörtlich, Regel dazu in `CLAUDE.md` geändert.
- Vergleichsspiel ausgewertet und in `docs/SPIEL.md` festgehalten.
- Mehrere Tausend Turmteile, keine feste Spielzeit, Abkühlen 10 bis 15 Sekunden.
- Plan für v0.2.0 aufgeschrieben.

**Warum**
- Das Repo ist öffentlich, dort sollen keine wörtlichen Zitate stehen.
- 600 Teile waren zu wenig, und 30 Sekunden Abkühlen passten nicht zum gewünschten Tempo.

**Geprüft**
- Keine wörtlichen Zitate mehr in den aktuellen Dateien, alle Links führen zu vorhandenen Dateien.

## v0.1.1 – Herstellungskette geklärt (23.12.2026, nur Doku)

**Was**
- `docs/SPIEL.md` neu geschrieben: Kette, Automatisierung, drei Händler, Techbaum, Trainingspark, Streik, Polieren und Glück, zweiter Turm, Balance.
- Entscheidungen Nr. 21 bis 40 und alle Antworten aus den 6 Fragerunden im Archiv festgehalten.
- Offene Fragen und nächster Schritt in der `README.md` aktualisiert.

**Warum**
- Preise, Maschinen und Förderbänder bauen auf der Kette auf. Sie musste feststehen, bevor die erste spielbare Version geplant wird.

**Geprüft**
- Alle Links in der Doku führen zu vorhandenen Dateien, das Lager ist unverändert.

**Bewusst offen gelassen**
- Preise und Tempo, Aufteilung der XP, Kran oder Aufzug, Aussehen des Techbaums. Das klären wir, wenn man schon spielen kann.

## v0.1.0 – Ordnerstruktur und Doku (23.12.2026)

**Was**
- Ordner angelegt: `src/` mit `daten`, `regeln`, `welt3d`, `oberflaeche` und `steuerung`, dazu `assets/`, `lager/`, `tests/` und `docs/`. Jeder noch leere Ordner hat eine kurze Erklärdatei.
- Alle 9 Kenney-Pakete nach `lager/` sortiert: 766 Modelle (GLB) mit Farbdateien und Vorschaubildern, 230 Sounds (OGG), alle Lizenzdateien.
- Die 9 Original-ZIPs unverändert nach `lager/zip/` verschoben.
- `README.md`, `CLAUDE.md`, `docs/SPIEL.md` und dieses Archiv angelegt.

**Warum**
- Spielregeln, 3D, Oberfläche, Steuerung und Daten sollen getrennt sein, damit sich Preise ohne Code ändern lassen und ein ganzer Durchgang ohne Grafik getestet werden kann.
- `lager/` und `assets/` sind getrennt, damit das Spiel klein bleibt und für Steam nur `assets/` eingepackt wird.
- Jedes Paket hat einen eigenen Ordner, weil die Farbdateien überall gleich heißen, aber verschieden sind.
- Aufbau nach dem Vorbild von ErstesSpiel, aber mit 3 statt 8 Archivdateien.

**Geprüft**
- Jede Datei im Lager ist mit dem Original im ZIP identisch, alle ZIPs sind unbeschädigt.
- Alle 766 Modelle laden in einem echten Browser mit three.js ohne Fehler, und jedes hat ein Vorschaubild.
- Alle 9 Lizenzen sind da, alle Links in der Doku führen zu vorhandenen Dateien.

**Bewusst weggelassen**
- Noch kein Spielcode. `assets/` ist leer, bis die ersten Modelle ausgewählt sind.
- Andere Dateiformate (FBX, OBJ, DAE, STL) bleiben nur in den ZIPs.

## Vorgeschichte (bis 23.12.2026)

In einem früheren Chat wurden Spielidee, Technik und Grundregeln festgelegt und 9 Kenney-Pakete ausgesucht und geprüft. Tobias hat sie am 23.12.2026 als ZIP hochgeladen und GitHub Pages eingeschaltet.
