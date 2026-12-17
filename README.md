# WoW Forever: Druiden-Leveling 1–60

Statische Übersicht für Drar Antula (Skyborne Windshaper, Druidin, Horde, Normal, EU). Stand der mitgelieferten Daten: 17.12.2026, Patch 1.60.1, Build 1.60.1.71427.

Die Seite bündelt den Talentbaum, die Questgebiete, die Skyborne-Route, die Grind-Tabelle, den Kill-Rechner und die Quellen. Lücken bleiben als „nicht belegt“ stehen. Es kommt kein Backend dazu; die App läuft direkt als GitHub Pages unter `/wow-forever-druide/`.

## Lokal ansehen

```bash
npm install
npm run dev
```

Die Vorschau liegt auf `http://127.0.0.1:5173/`. Produktion prüfen:

```bash
npm test
npm run lint
npm run build
npm run preview
```

`npm run build` prüft die Typen und schreibt `dist/`. Alle Asset-Pfade sind relativ (`base: './'`).

## GitHub Pages

1. Im Repository **Settings → Pages → Build and deployment → Source: GitHub Actions** wählen.
2. Änderungen auf `main` starten den Workflow `.github/workflows/deploy.yml`.
3. Der Workflow testet, baut und veröffentlicht `dist/`.
4. Die Seite ist danach unter `https://artzsimon.github.io/wow-forever-druide/` erreichbar.

## Daten

Kuratierte JSON-Dateien liegen in [`data/`](data/README.md):

- `talents.json` – Talentbaum und ForeverWisp-Reihenfolge 0/41/10
- `zones.json` – Gebiete, Client-Bänder, Teilgebiete, Questlevel, Quest-XP
- `grind.json` – Grind 30–59 ohne Modell-XP/h
- `xp.json` – XP-Kurve 1–59
- `copy.json` – deutsche Texte und Quellen
- `character.json` – Repo-Standard Level 32, Horde
- `meta.json` – Patch, Build, Speicher-Schlüssel

`data/raw/` enthält die älteren Rohdaten und wird von der App nicht geladen.

## Speicher im Browser

Eingaben (Level, Talentpunkte, Talented, Fraktion, Levelband, Kill-Rechner) landen automatisch unter dem Schlüssel `wow-forever-druide-v1` in `localStorage` und bleiben nach Neuladen und nach dem Schließen des Tabs erhalten.

- **Build leeren** setzt nur die Talentpunkte auf 0.
- **Gespeicherten Standard laden (Level 32)** stellt den Stand aus diesem Repository wieder her.
- **JSON kopieren**, **JSON-Datei laden** und **JSON übernehmen** sichern oder teilen den Stand. Eine Level-Änderung stellt das passende Levelband ein und gilt für Charakter, Talentpunkte und Kill-Rechner gemeinsam.
