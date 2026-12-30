# Bauplan

So ist der Code aufgeteilt. `tests/aufbau.test.js` prüft das bei jedem Durchlauf.

| Schicht | Aufgabe | Darf benutzen |
|---|---|---|
| `kern/` | Technik, die jedes Spiel braucht | nur sich selbst |
| `texte/` | Deutsch und Englisch | nur sich selbst |
| `daten/` | alle Zahlen und Listen | `texte` |
| `regeln/` | was im Spiel passiert, ohne Browser | `daten`, `texte`, `kern` |
| `welt3d/` | zeigt den Stand in 3D, ändert ihn nie | `regeln` und alles darunter |
| `oberflaeche/` | Anzeigen, Menü | `regeln` und alles darunter |
| `main.js` | verbindet alles, enthält keine Spielregel | alles |

## Vier Grundsätze

1. **Ein Zustand.** Alles, was im Spiel gilt, steht in einem einfachen Objekt `s`. Es lässt sich speichern, verschicken und vergleichen.
2. **Zwei Wege hinein.** Nur `befehl(s, wer, …)` und `schritt(s, dt)` ändern `s`. Ein Klick, ein Test und später ein Mitspieler im Netz benutzen denselben Weg.
3. **Ereignisse hinaus.** Die Regeln melden, was passiert ist (`s.ereignisse`). Welcher Ton dazu kommt, steht in der Tabelle `BEI` in `main.js`.
4. **Wiederholbar.** Fester Takt und Zufall aus dem Spielstand: Aus demselben Anfang wird immer dasselbe.

## Wenn es wächst

- Ab etwa zehn Dateien in einer Schicht kommen Unterordner nach Themen, zum Beispiel `regeln/fabrik/` und `welt3d/fabrik/`. In beiden Schichten heißen sie gleich.
- Eine Datei hat höchstens 400 Zeilen. Wird es mehr, wird nach Themen geteilt.
- Brauchen sich zwei Dateien gegenseitig, gehört das Gemeinsame in eine dritte.
- Wird die Tabelle `BEI` länger als etwa 30 Einträge, bekommt jedes Thema eine eigene.
- **Zu zweit:** `s.spieler` ist schon eine Liste. Es fehlen noch die Verbindung, der Abgleich und eine sichtbare zweite Figur.
