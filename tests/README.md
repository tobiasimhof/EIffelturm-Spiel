# Tests

Automatische Prüfungen, die Claude vor jeder neuen Version laufen lässt.

- `npm test`: Spielregeln ohne Grafik, dazu ob alle Dateien und Lizenzen da sind. Ein Bot (`bot.js`) spielt dabei den ganzen Pfeiler im Schnelldurchlauf und kauft alles. Mit `LISTE=1 npm test` steht dabei, wann er was kauft.
- `npm run test:browser`: das Spiel im echten Browser mit Tastatur, Maus und Stift.
- `node tests/browser/bilder.cjs`: Bilder aller Arbeitsschritte zum Ansehen, landen in `test-output/`.
