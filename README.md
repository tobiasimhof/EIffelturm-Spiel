# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.18.0 vom 25.12.2026 |
| **Letzter Schritt** | Kran: hebt Träger von einer Sammelstation am Boden zu Sammelstationen, die man oben an die Stege hängt. |
| **Nächster Schritt** | offen. Zur Wahl stehen der Händler mit den Arbeitern, der zweite Bereich oder Kleinigkeiten aus den Rückmeldungen. Ausblick oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Leertaste springen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen (alles, auch Ofen, Walzwerk und Stände), R drehen, F einrasten oder frei bauen, B Förderband oder Gießrinne legen, Esc Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Am Turm:** Findet man die Stellen zum Einsetzen leicht? Wie fühlen sich Springen, Stürzen und die Treppe an?
2. **Gießrinne (neu in v0.15.0):** Findet man ohne Erklärung heraus, dass sie vorn am Ofen beginnt? Reichen zwei Rinnen?
3. **Umbauen und Bänder:** Fühlt sich das Legen Stück für Stück gut an, auch mit dem Stift? Findet man Eingang und Ausgang sofort?
4. **Sammelstation (neu in v0.16.0):** Der Pfeiler dauert jetzt länger, weil nichts mehr von allein eingebaut wird. Fühlt sich das gut an, oder soll Stärke über 5 hinausgehen? Mit dem Kran ist es wieder deutlich schneller.
5. **Laufband und Sprungglocke (neu in v0.17.0):** Ist der Takt auf dem Laufband gut zu treffen, auch mit dem Stift? Passt die Glocke, oder soll man lieber wirklich über etwas hinüberspringen?
6. **Nach dem ersten Pfeiler:** Welche Bereiche kommen dann, und wie helfen Arbeiter beim Einsetzen? Tobias' Idee: ein Aufzug in der Mitte, wenn sich die vier Pfeiler verbinden. Die Richtung steht in [`docs/SPIEL.md`](docs/SPIEL.md), Einzelheiten vorher mit „Grill Me“ klären.
7. **Kran (neu in v0.18.0):** Gefällt er so? Findet man heraus, dass man die zweite Sammelstation oben auf dem Steg mit Q aufhängt? Der Plan sah vor dem Bau ein Bild vor, Tobias hat ihn stattdessen über Nacht bauen lassen. Er lässt sich einzeln wieder herausnehmen.
8. **Name** des Spiels
9. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

## Wegweiser

| Ordner oder Datei | Was liegt dort? |
|---|---|
| [`CLAUDE.md`](CLAUDE.md) | Arbeitsregeln für jeden Chat |
| [`docs/SPIEL.md`](docs/SPIEL.md) | Das Spielkonzept ausführlich |
| [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md) | Je Version: Datum, was geändert wurde und warum |
| [`docs/archiv/ENTSCHEIDUNGEN.md`](docs/archiv/ENTSCHEIDUNGEN.md) | Alle Entscheidungen mit Begründung |
| [`docs/archiv/RUECKMELDUNGEN.md`](docs/archiv/RUECKMELDUNGEN.md) | Tobias' Rückmeldungen, zusammengefasst |
| [`index.html`](index.html) | Die Startseite des Spiels mit Startbild, Anzeigen und Menü |
| [`src/daten/`](src/daten/) | Preise, Zeiten, Mengen, Bauteilliste des Turms |
| [`src/regeln/`](src/regeln/) | Spielregeln: Herstellung, Kaufen, Hinstellen, Förderbänder, Speichern |
| [`src/welt3d/`](src/welt3d/) | Alles Sichtbare in 3D: Hände, Baustelle, Turm, Licht |
| [`src/oberflaeche/`](src/oberflaeche/) | Anzeigen, Menüs, Fenster zum Kaufen |
| [`src/steuerung/`](src/steuerung/) | Maus, Tastatur, Kamera |
| [`assets/`](assets/) | Modelle, Sounds und Schrift, die wirklich im Spiel sind |
| [`lager/`](lager/) | Vorrat: alle Kenney-Modelle und -Sounds, dazu die Original-ZIPs |
| [`tests/`](tests/) | Automatische Prüfungen |
| [`vendor/`](vendor/) | three.js 0.188.0, unverändert (MIT-Lizenz) |
| [`werkzeuge/`](werkzeuge/) | Hilfsprogramm für die Versionsnummer |

Modelle und Sounds stammen von [Kenney](https://www.kenney.nl) (CC0), die Schrift ist Zilla Slab von Mozilla (OFL).
