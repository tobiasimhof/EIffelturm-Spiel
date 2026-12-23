# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen rühren, gießen, abkühlen lassen, walzen, zum Turm tragen und festnieten. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.1.2 vom 23.12.2026 (nur Doku) |
| **Letzter Schritt** | Vergleichsspiel ausgewertet, Turmgröße und Tempo angepasst, Rückmeldungen zusammengefasst. Es gibt noch keinen Spielcode. |
| **Nächster Schritt** | v0.2.0, die erste spielbare Version, nur mit Handarbeit. Der Plan steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) und wartet auf Tobias' OK. |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ (das Spiel erscheint dort mit der ersten spielbaren Version) |

## Offene Fragen

1. **Steuerung und Kamera:** Vorschlag im Plan für v0.2.0
2. **Turm und Geld:** genau 18.038 Teile wie beim echten Turm? Bringen höhere Abschnitte mehr Geld? Siehe „Balance“ in [`docs/SPIEL.md`](docs/SPIEL.md).
3. **Techbaum:** Wie sieht er im Menü des Händlers aus?
4. **Trainingspark:** Wie teilen sich die XP auf? Klären wir beim Spielen.
5. **Förderbänder:** Wie genau platziert man sie?
6. **Turm:** Kran oder Aufzug, und wie wird das Platzieren automatisiert?
7. **Name** des Spiels
8. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

## Wegweiser

| Ordner oder Datei | Was liegt dort? |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Arbeitsregeln für jeden Chat |
| [`docs/SPIEL.md`](docs/SPIEL.md) | Das Spielkonzept ausführlich |
| [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) | Je Version: Datum, was geändert wurde und warum |
| [`docs/archiv/ENTSCHEIDUNGEN.md`](docs/archiv/ENTSCHEIDUNGEN.md) | Alle Entscheidungen mit Begründung |
| [`docs/archiv/RUECKMELDUNGEN.md`](docs/archiv/RUECKMELDUNGEN.md) | Tobias' Rückmeldungen, zusammengefasst |
| [`src/daten/`](src/daten/) | Preise, Zeiten, Mengen, Bauteilliste des Turms |
| [`src/regeln/`](src/regeln/) | Spielregeln: Geld, Herstellung, Arbeiter, Speichern |
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Figur, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle und Sounds, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0).
