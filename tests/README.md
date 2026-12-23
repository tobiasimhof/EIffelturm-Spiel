# Tests

Automatische Prüfungen, die Claude vor jeder neuen Version laufen lässt.

- `npm test`: Spielregeln ohne Grafik, dazu ob alle Dateien und Lizenzen da sind. Ein Bot (`bot.js`) spielt dabei den ganzen Turmfuß im Schnelldurchlauf.
- `npm run test:browser`: das Spiel im echten Browser mit Tastatur, Maus und Stift.
- `node tests/browser/bilder.cjs`: Bilder aller Arbeitsschritte zum Ansehen, landen in `test-output/`.
