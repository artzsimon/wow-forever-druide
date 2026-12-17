# WoW Forever – Recherche (7.12.2026)
Version: World of Warcraft: Forever (Blizzard, offiziell), Launch 4.11.2026, Patch 1.60.1 (Client-Build 1.60.1.71309 laut ForeverChanges, 5.12.).
Classic+-Version vor Molten Core, Cap 60, überarbeitete Talente (Druide 52 statt 47), >1000 neue Quests, neue Zonen (Zephras Isle, Riverglades, Shen'dralas, Mount Hyjal), Skyborne-Rasse.
XP-Kurve unverändert (Kris Zierhut via Icy Veins), offizielle Realms 1x. Dungeon-Kill-XP 60% Classic (seit 8.11.).
Privatserver mit eigenen Raten: Forever Plus 1x, Hyjal 5x Standard (0-5x), Iserle 1-3x, Zamolxia 1x (Dungeon 1.8x).
Rohdaten: raw/ (HTML/Text), druid_talents.json (ForeverChanges-Clientdaten), zone_quest_agg.json/zones_page.json (Quest-Zählung aus foreverchanges.pro/quests/list.json), nhj_grind.json (NOHITJEROME Grind-Schätzungen, Annahme 120 Kills/h).

## Nachtrag 15.12.2026
Client-Build laut offiziellem Manifest (us.version.battle.net/v2/products/wowf/versions, abgerufen 15.12.2026): 1.60.1.71427 in allen Regionen. Zwischenstände laut grimlightdepot.com/builds/: 71346 (zuerst gesehen 09.12.2026, 00:58 UTC), 71427 (14.12.2026, 18:41 UTC).
Offizielle Hotfix-Liste (news.blizzard.com/en-us/article/24315281/wow-forever-hotfixes-december-14-2026) mit Blöcken 08., 09., 10., 11., 14.12.2026: kein Druiden-Hotfix, keine XP-Änderung. Leveling-relevant: 09.12. Weltbuffs Warchief's Blessing/Might of Stormwind in allen Hauptstädten, nicht mehr in Durotar/Brachland (u. a.); 10.12. Riverglades Murloc Tideskimmer heilt weniger, 1,5 s Zauberzeit.
Raids (Level 60) seit 09.12.2026 23:00 UTC offen: news.blizzard.com/en-us/article/24320506/world-of-warcraft-forever-raids-now-live
Quest-XP neuer Zonen (ForeverChanges-Zonenseiten, 15.12.2026) unverändert gegenüber 08.12.
Charakter Drar Antula: Level 32 (Stand 15.12.2026, Angabe Simon).

## 17.12.2026 – Quellen-Audit und Überarbeitung auf Forever-Clientdaten
- Simon (Go): komplett wie vorgeschlagen überarbeiten, NOHITJEROME-Modell-XP/h entfernen.
- Gebietstabelle: Levelbänder jetzt aus wowfdb.com/zones/ (Forever-Client, Build 1.60.1.71427, Datenstand 10.12.2026). Neu: Spalten „Niedrige Teilgebiete / niedrigste Mobs“, „Hohe Teilgebiete“, „Horde-/Allianz-Quests: Min / Median“ (ForeverChanges-Zonenseiten, Build 1.60.1.71427, nur Quests mit XP). Hubs weiter aus wowforeverplaybook.
  - Beispiele Client-Band: Desolace 30–39 (Norden/Mitte 30–34, Süden/Osten 35–39), Thousand Needles 24–35, STV 30–44, Dustwallow 36–43, Swamp of Sorrows 36–43, Riverglades 36–44, Azshara 42–55, Western Plaguelands 46–57, Winterspring 55–60.
  - Horde-Questlevel Min/Median: Desolace 31/37, STV 30/43,5, Arathi 32/40, Tanaris 38/53, Hinterlands 42/48.
- Grind-Tabelle: XP/h-Modell entfernt; Spalte „Teilgebiet“ ergänzt (foreverdroprate, wow-forever.gg; sonst „Ort nicht belegt“). Mob-Level gegen wowfdb geprüft: Thunderhead Skystormer 50–51, Spitelash Siren 50–52, Stonelash Pincer 56–57, Stonelash Flayer 58–59, Twilight Avenger 57–59. Wowhead Forever weicht ab: Stonelash Flayer 57–58, Thunderhead Skystormer 50–52, Twilight Avenger 58–59. XP/Kill weiter aus NOHITJEROME (nicht neu geprüft).
- Skyborne-Route: Hinweis zur Desolace-Aufteilung ergänzt.
- Datenstand 17.12.2026; Hotfixes 15./16.12.: kein Druiden-Hotfix, keine XP- oder Mob-Level-Änderung; Build weiter 1.60.1.71427.
- Rohdaten des Audits: /workspace/desolace-check/, /workspace/zonen-check/, /workspace/grind-orte/.
- Offen (nicht belegt): Mob-Level auf dem Server (Live-Messung), Teilgebiete einiger Grind-Mobs, Live-XP/h Questen, Shen'dralas-Levelband.

## 17.12.2026 – [t4u] „wenn ich daten darin änder wie level oder talentbaum übernimmt er es nciht“
- Ursache A (JS-Fehler): nein. Quelle und veröffentlichtes Modul syntaktisch OK; jsdom-Laufzeittest: Level-Felder (gemeinsamer Zustand), Talentklicks, Fraktion reagieren.
- Ursache B (keine Persistenz): ja. Alle Eingaben lagen nur im useState und sprangen bei jedem Öffnen/Neuladen auf Level 32 / Standardbuild / Horde zurück. Zusätzlich war „Dein Charakter → Level“ fester Text „32 …“.
- Zusätzlich: Bei Level 32 sind alle 23 Punkte vergeben; ein Talentklick wurde still ignoriert, ebenso „−“ auf ein Talent, auf dem höhere Talente aufbauen.
- Fix (veröffentlicht 13:51 MEZ): Eingaben werden in window.name gemerkt (localStorage ist im sandbox="allow-scripts"-Rahmen gesperrt, SecurityError im Chrome-Test) → übersteht Neuladen im selben Tab/Ansicht, nicht das Schließen. Charakter-Level folgt dem Level-Feld; Levelwechsel stellt das Levelband der Questgebiete passend ein; Talentklicks ohne Wirkung zeigen einen Grund; Button „Gespeicherten Stand laden (Level 32)“; „Zurücksetzen“ heißt jetzt „Build leeren“. Hinweis auf der Page: nicht in die Page zurückgeschrieben, neues Level für Bot-Updates im Chat nennen.
- Chrome-Test im sandbox-Rahmen: Level 37 + Talentpunkt blieben nach location.reload erhalten.
