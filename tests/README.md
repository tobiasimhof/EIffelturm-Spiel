# Tests

Automatische Prüfungen, die Claude vor jeder neuen Version laufen lässt.

- `npm test`: Spielregeln ohne Grafik, dazu ob alle Dateien und Lizenzen da sind. Ein Bot (`bot.js`) spielt dabei den ganzen ersten Pfeiler im Schnelldurchlauf und kauft alles. Mit `LISTE=1 npm test` steht dabei, wann er was kauft.
- `oben.js` baut für Tests und Bilder ein Spiel mit Aufzug, Hebebühne, Bändern und Stationen oben im Turm auf.
- `npm run test:browser`: das Spiel im echten Browser mit Tastatur, Maus und Stift.
- `node tests/browser/filmbilder.cjs`: Bilder von Anfang und Ende, auch einzeln: `london:3 schlange:13` heißt Bild und Sekunde.
- `node tests/browser/titelbild.cjs`: das Titelbild für itch.io.
- `node tests/browser/rohrbilder.cjs`: Bilder von allem, was man durch die Fernrohre entdeckt.
- `node tests/browser/bilder.cjs`: Bilder aller Arbeitsschritte zum Ansehen, landen in `test-output/`. Mit `SPRACHE=en` davor gibt es sie auf Englisch.

## Tipps

- Einzeln geht es schneller: `node tests/browser/band.cjs`, ebenso `durchlauf.cjs anfang`, `durchlauf.cjs ende`, `steuerung.cjs`, `stift.cjs`, `handel.cjs`, `park.cjs`, `abgeben.cjs`, `arbeiter.cjs`, `streik.cjs`, `abzweig.cjs`, `film.cjs anfang`, `film.cjs ende`, `musik.cjs`, `fernrohr.cjs`, `zweiter.cjs`, `vier.cjs`, `etage.cjs`, `hinauf.cjs`, `zweite.cjs`, `schaft.cjs`, `spitze.cjs`, `paris.cjs`, `grafik.cjs`, `aufzug.cjs`, `rad.cjs`, `akkord.cjs`, `mitnehmen.cjs`, `englisch.cjs laeden`, `englisch.cjs wechsel`, `rahmen.cjs`, `polieren.cjs`, `glueck.cjs` und `werke.cjs`. Für Bilder die Namen dazuschreiben: `node tests/browser/bilder.cjs band werkzeuge`.
- Höchstens drei Browser gleichzeitig, und die ganze Reihe allein laufen lassen. Ohne Grafikkarte wird es sonst zu langsam, und Tests brechen nach 15 Sekunden Warten ab.
- Das Fangen der Maus ist in den Tests nachgebaut (`hilfe.cjs`). Mit echt gefangener Maus schafft der ferngesteuerte Browser nur 2 Bilder je Sekunde. Das echte Fangen prüft `steuerung.cjs` einmal extra.
- Die Figur schaut aus nur 0,84 Höhe. Auf Dinge mit Höhe deshalb genau dort zielen, wo man sie sieht, beim Förderband zum Beispiel auf `[x, 0.13, z]` statt auf den Boden.
- Scheitert ein Lauf, liegt ein Bild davon in `test-output/`. Erst ansehen: Oft hat das Spiel recht und nicht der Test.
- Neue Preise vorher mit dem Bot messen: Automatisieren nach 40 bis 55 Minuten, höchstens 5 Minuten zwischen zwei Käufen.
