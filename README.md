# Eiffelturm-Spiel

> Arbeitstitel. Diese Datei wird in jedem neuen Chat zuerst gelesen und bleibt kurz. Einzelheiten stehen in `docs/`.

**Spielidee:** Ein 3D-Aufbauspiel, in dem man den Eiffelturm baut. Man läuft mit einer eigenen Figur über die Baustelle und macht am Anfang alles von Hand: Erz und Kohle holen, Eisen schmelzen, gießen, abkühlen lassen, walzen und zum Turm tragen. Mit dem verdienten Geld kommen nach und nach Maschinen, Arbeiter und Förderbänder dazu. Gespielt wird am PC im Browser, später auf Steam.

## Stand

| | |
|---|---|
| **Aktuelle Version** | v0.32.0 vom 25.12.2026 |
| **Letzter Schritt** | v0.32.0: An allen vier Pfeilern gleichzeitig entsteht die erste Etage, danach läuft man oben von Pfeiler zu Pfeiler. |
| **Nächster Schritt** | v0.33.0: an allen vier Pfeilern gleichzeitig weiter bis zur zweiten Etage. Der Plan steht oben in [`docs/archiv/VERSIONEN.md`](docs/archiv/VERSIONEN.md), Tobias' OK ist da. Danach v0.34.0 (Aufzug), dafür läuft noch „Grill Me“. |
| **Fest eingeplant** | Vor v1.0.0 ein eigener Grafik-Block für den PC, siehe „Aussehen“ in [`docs/SPIEL.md`](docs/SPIEL.md) |
| **Live-Link** | https://tobiasimhof.github.io/EIffelturm-Spiel/ |

**Steuerung:** WASD laufen, Leertaste springen, Maus umsehen. E oder Mausklick benutzt, was man anschaut, gedrückt halten nur beim Walzen. Q umstellen (alles, auch Ofen, Walzwerk und Stände), R drehen, F einrasten oder frei bauen, X ins Lager legen oder loslassen, V verkaufen, B Förderband oder Gießrinne legen (B wechselt, ein Klick auf ein liegendes Band zweigt ab), Esc fertig mit Bauen, sonst Menü und Pause. Mit dem Stift am Tablet: ziehen zum Umsehen, eine Station antippen statt E, die Knöpfe unten im Bild gehen auch.

## Offene Fragen

1. **Am Turm:** Findet man die Stellen zum Einsetzen leicht? Wie fühlen sich Springen, Stürzen und die Treppe an?
2. **Esc am Tablet:** Beendet es auch das Vollbild? (Dann hilft Enter oder „Fertig“.)
3. **Erste Etage (v0.32.0):** Findet man sich mit vier Baustellen zugleich zurecht? Bleibt es am Tablet flüssig?
4. **Weitere Öfen (v0.26.0) und Bandbrücken (v0.31.0):** Mit zwei Öfen klappt es gut. Lassen sich auch drei und vier gut anschließen? Lohnt sich jeder neue Ofen spürbar? Bleibt es am Tablet flüssig, wenn alles steht? Kommt die Brücke jetzt gleich beim ersten Versuch?
5. **Kran:** Reicht der Riesenmast zusammen mit einem zweiten Kran am Steg bis ganz nach oben? Sind 4 und später 8 Kräne genug?
6. **Arbeiter und Streik:** Stimmen Tempo und Ausbildungszeit? Kommt der Streik zu oft oder zu selten?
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
