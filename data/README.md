# Daten

Die App liest nur die kuratierten JSON-Dateien in diesem Ordner. Sie stammen aus der überarbeiteten Page vom 17.12.2026 (Patch 1.60.1, Build 1.60.1.71427). Ein Patch-Update ist ein Diff an diesen Dateien, ohne die Rechenlogik anzufassen.

| Datei | Inhalt |
| --- | --- |
| `talents.json` | 52 Druiden-Talente, Baumlayout, Voraussetzungen, englische Rangtexte aus den Clientdaten, ForeverWisp-Reihenfolge 0/41/10 |
| `zones.json` | Questgebiete, Forever-Client-Bänder, Teilgebiete, Questlevel Min/Median, Quest-XP, Hubs, Levelbänder der Ansicht |
| `grind.json` | Grind-Zeilen 30–59: Mob, Forever-Client-Level, XP/Kill, Teilgebiet oder „Ort nicht belegt“ |
| `xp.json` | XP bis zum nächsten Level, Level 1–59 (Summe 4.084.700 bis 60) |
| `copy.json` | Deutsche Texte, Tabellen, Hinweise und die 39 Quellen |
| `character.json` | Repo-Standard: Drar Antula, Level 32, Horde |
| `meta.json` | Patch, Build, Datenstand, localStorage-Schlüssel |
| `raw/` | Unveränderte Rohdaten der Recherche. Die App lädt sie nicht. `zones_page.json` hat bei neuen Zonen noch Quest-XP 0; die Page vom 17.12.2026 hat diese Werte nachgezogen. |

Lücken bleiben in den Texten und Tabellen als „nicht belegt“ stehen. Fehlende Zahlen werden nicht ergänzt.
