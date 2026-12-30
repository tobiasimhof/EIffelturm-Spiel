# Erfahrungen aus „Build a French Tower“

99 Versionen in sieben Tagen, vom leeren Repo bis itch.io.

## Das hat gut funktioniert

- **Kleine Versionen mit Plan und OK.** Nie lag mehr als ein Arbeitsschritt zwischen zwei spielbaren Fassungen.
- **Regeln ohne 3D.** 311 Tests laufen ohne Browser. Ein automatischer Mitspieler hat gemessen, wie lange ein Abschnitt dauert.
- **Alle Zahlen an einem Ort.** Das Tempo ließ sich ändern, ohne Code zu suchen.
- **Entscheidungen mit Nummer und Grund.** Niemand musste rätseln, warum etwas so ist.
- **Nach jeder Version selbst spielen.** Fast alle guten Änderungen kamen daher.
- **Screenshots ansehen.** Tests merken nicht, wenn etwas hässlich ist.

## Das hat Zeit gekostet

| Was | Besser |
|---|---|
| Die Perspektive wurde nach v0.5.0 gewechselt | in den [Startfragen](startfragen.md) klären |
| Englisch kam kurz vor dem Launch, danach standen über 1.100 Texte im Wörterbuch | von Anfang an zweisprachig |
| Es gibt genau eine Figur, zu zweit ginge nur mit großem Umbau | Spieler gleich als Liste |
| Manche Mechanik wurde bald ersetzt, zum Beispiel der Seilzug durch die Sammelstation | erst als Prototyp ausprobieren |
| `main.js` wurde 700 Zeilen lang, 14 Regel-Dateien brauchen sich gegenseitig | Grenzen von Anfang an mit Tests |
| Das Spielkonzept wuchs auf fast 14.000 Wörter | eine kurze Datei je Thema |
| 27 der 99 Versionen waren reine Doku | Doku mit der nächsten Version mitnehmen |
| Freunde kamen erst kurz vor dem Launch dazu, der erste ganze Durchgang danach | ab dem Prototyp testen lassen |

## Zu itch.io

- Die ZIP-Datei braucht `index.html` ganz oben, höchstens 1.000 Dateien.
- Einen Server für Mehrspieler oder Bestenlisten gibt es dort nicht.
- In die Suche kommt ein Spiel erst nach einiger Zeit. Die ersten Besucher kamen fast alle über ein passendes Stichwort („incremental“).
- Die Klickanleitung liegt im alten Repo unter `docs/itch/anleitung.md`.
