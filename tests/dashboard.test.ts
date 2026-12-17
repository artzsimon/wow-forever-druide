import { describe, expect, it } from "vitest";
import { copy, meta, zones } from "../src/data";
import { de } from "../src/lib/format";
import {
  addPoint,
  availablePoints,
  canAdd,
  fromOrder,
  removePoint,
  spentAll,
  spentIn,
  valid,
} from "../src/lib/talents";
import { defaultState, exportJson, importJson, loadState, saveState, withLevel } from "../src/lib/storage";
import { computeCalc, cumulative, killXp, totalTo60 } from "../src/lib/xp";
import { grindInBand, zonesInBand } from "../src/lib/zones";
import { renderPage } from "../src/render";

function memory() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
  };
}

describe("Talente", () => {
  it("lädt den ForeverWisp-Präfix für Level 32 und den vollen 0/41/10-Baum", () => {
    const early = fromOrder(availablePoints(32, 0));
    expect(availablePoints(32, 0)).toBe(23);
    expect(spentAll(early)).toBe(23);
    expect(spentIn(early, "B")).toBe(0);
    expect(valid(early)).toBe(true);
    const full = fromOrder(51);
    expect(spentIn(full, "B")).toBe(0);
    expect(spentIn(full, "F")).toBe(41);
    expect(spentIn(full, "R")).toBe(10);
    expect(valid(full)).toBe(true);
    expect(availablePoints(60, 5)).toBe(51);
    expect(availablePoints(9, 0)).toBe(0);
  });

  it("erklärt blockierte Klicks", () => {
    const build = fromOrder(23);
    expect(addPoint(build, "Ferocity", 23).message).toContain("ist schon voll");
    expect(addPoint(build, "Feral Charge", 23).message).toContain("Kein freier Talentpunkt");
    const open = addPoint(build, "Moonkin Form", availablePoints(40, 0));
    expect(open.message).toContain("ist noch gesperrt");
    expect(open.build).toBe(build);
    expect(removePoint(build, "Ferocity").message).toContain("lässt sich nicht entfernen");
    expect(canAdd(build, "Ferocity", 23)).toBe(false);
  });
});

describe("XP", () => {
  it("behält die Classic-Kurve und die Kill-Formel", () => {
    expect(totalTo60()).toBe(4084700);
    expect(cumulative[0]).toBe(0);
    expect(cumulative[59]).toBe(4084700);
    expect(de(4084700)).toBe("4.084.700");
    expect(killXp(32, 0)).toBe(205);
    expect(killXp(1, 0)).toBe(50);
    expect(killXp(10, -6)).toBe(0);
    expect(killXp(32, 4)).toBe(246);
    expect(killXp(32, 5)).toBe(246);
    const calc = computeCalc(32, "", "1", "0", false, false);
    expect(calc.per).toBe(205);
    expect(calc.killsNext).toBe(266);
    expect(calc.rest).toBe(cumulative[59] - cumulative[31]);
    expect(computeCalc(32, "12000", "1", "0", true, true).per).toBe(Math.round(205 * 2 * 1.05));
    expect(computeCalc(60, "10", "1", "0", false, false).rest).toBe(0);
  });
});

describe("Gebiete", () => {
  it("filtert Horde und Allianz nach Client-Band und lässt Quest-XP der neuen Zonen stehen", () => {
    const horde = zonesInBand("H", "30").map((zone) => zone.slug);
    expect(horde).toContain("desolace");
    expect(horde).toContain("stranglethorn-vale");
    expect(horde).not.toContain("teldrassil");
    expect(horde).not.toContain("mount-hyjal");
    const alliance = zonesInBand("A", "1").map((zone) => zone.slug);
    expect(alliance).toContain("teldrassil");
    expect(alliance).not.toContain("mulgore");
    const zephras = zones.find((zone) => zone.slug === "zephras-isle");
    expect(zephras?.horde.xp).toBe(46560);
    expect(zephras?.alliance.xp).toBe(45565);
    const grind = grindInBand("30");
    expect(grind[0]?.level).toBe(30);
    expect(grind.some((row) => row.level >= 40)).toBe(false);
    expect(grind.some((row) => row.place.startsWith("Ort nicht"))).toBe(true);
  });
});

describe("Speicher", () => {
  it("schreibt den versionierten Schlüssel und stellt ihn wieder her", () => {
    expect(meta.storageKey).toBe("wow-forever-druide-v1");
    const storage = memory();
    expect(loadState(storage).lvlS).toBe("32");
    const changed = withLevel({ ...defaultState(), build: {} }, "37");
    expect(changed.band).toBe("30");
    expect(changed.lvlS).toBe("37");
    saveState(changed, storage);
    const loaded = loadState(storage);
    expect(loaded.lvlS).toBe("37");
    expect(loaded.band).toBe("30");
    expect(loaded.build).toEqual({});
    expect(storage.getItem("wow-forever-druide-v1")).toContain('"version":1');
  });

  it("fällt bei Schaden auf den Standard zurück und importiert einen gültigen Stand", () => {
    const storage = memory();
    storage.setItem(meta.storageKey, "{");
    expect(loadState(storage).lvlS).toBe("32");
    storage.setItem(meta.storageKey, JSON.stringify({ version: 2, lvlS: "50" }));
    expect(loadState(storage).lvlS).toBe("32");
    const bad = importJson('{"version":1,"build":{"Moonkin Form":1}}', defaultState());
    expect(bad.ok).toBe(false);
    const partial = importJson('{"version":1,"lvlS":"45"}', defaultState());
    expect(partial.ok).toBe(true);
    if (partial.ok) {
      expect(partial.state.lvlS).toBe("45");
      expect(partial.state.band).toBe("40");
      expect(spentAll(partial.state.build)).toBe(23);
    }
    const round = importJson(exportJson(withLevel(defaultState(), "36")), defaultState());
    expect(round.ok && round.state.lvlS).toBe("36");
  });
});

describe("Seite", () => {
  it("zeigt den Repo-Standard und schaltet Fraktion, Level und Quellen mit", () => {
    const html = renderPage(defaultState());
    expect(html).toContain("Drar Antula");
    expect(html).toContain("Skyborne (Windshaper) · Druide");
    expect(html).toContain("Verteilt 23 von 23 Punkten");
    expect(html).toContain("Level 32");
    expect(html).toContain('data-fac="H" aria-pressed="true"');
    expect(html).toContain("Desolace");
    expect(html).toContain("Shadowprey Village");
    expect(html).toContain("Stonelash Flayer dort 57–58");
    expect(html).toContain("Thunderhead Skystormer 50–52");
    expect(html).toContain("Twilight Avenger 58–59");
    expect(html).toContain("120 Kills pro Stunde");
    expect(html).toContain("wow-forever-druide-v1");
    expect(html).toContain("Build leeren");
    expect(html).toContain("Gespeicherten Standard laden (Level 32)");
    expect(html.match(/target="_blank"/g)).toHaveLength(copy.sources.length);
    expect(copy.sources).toHaveLength(39);

    const leveled = renderPage(withLevel(defaultState(), "40"));
    expect(leveled).toContain("Level 40");
    expect(leveled).toContain("Verteilt 23 von 31 Punkten");
    expect(leveled).toContain('data-band="40" aria-pressed="true"');

    const alliance = renderPage({ ...defaultState(), fac: "A", band: "1" });
    expect(alliance).toContain("Teldrassil");
    expect(alliance).toContain("Dolanaar");
    expect(alliance).not.toContain("Bloodhoof Village");
    expect(alliance).toContain("Allianz-Quests: Min / Median");
  });
});
