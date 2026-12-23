# src: das Spiel selbst

| Ordner | Aufgabe |
|---|---|
| `daten/` | Zahlen und Listen |
| `regeln/` | Was im Spiel passiert |
| `welt3d/` | Wie es in 3D aussieht |
| `oberflaeche/` | Was über dem 3D-Bild liegt |
| `steuerung/` | Was Maus und Tastatur auslösen |

`regeln/` benutzt nur `daten/`. Die drei anderen Bereiche lesen den Spielstand und lösen Aktionen aus, entscheiden aber nichts selbst.
