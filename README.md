# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.24.0 vom 25.12.2026 |
| **Letzter Schritt** | v0.24.0: Förderbänder zweigen in bis zu drei Richtungen ab, ein Greifarm belädt mehrere Bänder, je Walzwerk nur ein Greifarm. |
| **Nächster Schritt** | Tobias testet v0.21.0 bis v0.24.0. Danach v0.25.0: die letzten zwei Pfeiler, an mehreren gleichzeitig bauen, weitere Öfen und Walzwerke. **Erst Plan vorlegen und OK abwarten.** Ausblick oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md). |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Leertaste springen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen (alles, auch Ofen, Walzwerk und Stände), R drehen, F einrasten oder frei bauen, X ins Lager legen oder loslassen, V verkaufen, B Förderband oder Gießrinne legen (B wechselt, auf einem Bandstück zweigt man ab), Esc fertig mit Bauen, sonst Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Am Turm:** Findet man die Stellen zum Einsetzen leicht? Wie fühlen sich Springen, Stürzen und die Treppe an?
2. **Esc am Tablet:** Beendet es auch das Vollbild? (Dann hilft Enter oder „Fertig“.)
3. **Weitere Öfen und Walzwerke (v0.25.0):** Was kosten sie, wie viele, und wo dürfen sie stehen? Bisher bleibt der Ofen auf dem ersten Bauplatz.
4. **Kran:** Er gefällt und bleibt. Reicht der Riesenmast zusammen mit einem zweiten Kran am Steg bis ganz nach oben?
5. **Arbeiter und Streik:** Stimmen Preise, Tempo und Ausbildungszeit? Kommt der Streik zu oft oder zu selten?
6. **Name** des Spiels
7. **Vor Steam:** Soll der Code öffentlich auf GitHub bleiben?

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
