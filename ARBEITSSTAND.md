# Arbeitsstand

Für alle, die gleichzeitig an diesem Repo arbeiten. Wer etwas beginnt oder abschließt, passt die Liste an.

## Gerade in Arbeit

| Thema | Betroffene Dateien |
|---|---|
| Hitze-Regel: Feuerrate heizt stärker als die Waffenstufe | `js/data/balance.js` |
| Münzen in Mission 7 bis 10 | `js/data/levels-more.js`, `js/data/levels-end.js` |
| „Passend drosseln“ an der Hitzemarke, einmaliger Hinweis zur stärkeren Hitze (Zweig `ui-drosseln`) | `js/ui/hitze.js`, `js/ui/workshop.js`, `js/ui/station.js`, `js/model/einbau.js`, `js/model/save.js` |
| Preis der Aegis, Attribute beim Kauf eines Schiffs | `js/data/ships.js`, `js/data/ships-more.js`, Kauf in `js/model/actions.js` |
| Randgeschütze in Engen, wilde Eigenschaften ab Stufe 7 (fertig, wird eingebaut) | `js/game/druck.js`, `js/game/wild.js`, `js/model/wild.js`, `js/game/combat.js`, `js/gfx/fx.js`, `js/gfx/shots.js`, `js/gfx/enemy-art.js` |

An diesen Dateien bitte nichts Größeres umbauen, ohne sich vorher abzustimmen.

## Zuletzt dazugekommen

- Flugknöpfe als ein Block auf einer Seite, Seite wählbar in den Optionen
- Waffenblatt mit geteiltem Feuerrate-Knopf; rollt auf kleinen Handys nicht mehr, liegt im Querformat neben dem Schiff, Waffenkühler lassen sich nach dem Ausbauen der Waffe gleich herausnehmen
- Balancing der Missionen 7 bis 10, Aegis mit mehr Strom ab Werk

## Regeln

1. Vor der Arbeit und vor jedem Hochladen `git fetch origin` und Neues von `origin/main` einarbeiten: zusammenführen, nie überschreiben, kein `rebase`, kein `force`.
2. Auf `main` kommen nur geprüfte Stände. Eigene Arbeit liegt bis dahin auf einem eigenen Zweig.
3. Prüfen mit `tools/pruefen.ps1`. Die letzte Zeile muss mit `GESAMT: OK` beginnen; Abweichungen von den Vergleichswerten müssen erklärbar sein.
4. `tools/soll.txt` (Vergleichswerte) schreibt nur, wer zusammenführt, in einem eigenen Commit.
5. Commits nur mit der noreply-Adresse von GitHub. Keine Mailadressen, Zugangsdaten oder persönlichen Pfade in Dateien und Nachrichten.
6. Was das Spiel tun soll, steht in `SPIELDEFINITION.md`, der Aufbau in `ARCHITEKTUR.md`.
