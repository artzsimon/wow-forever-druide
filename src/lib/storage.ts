import { bands, character, meta } from "../data";
import { availablePoints, cleanBuild, fromOrder, unknownTalentNames, type Build } from "./talents";
import { oneOf } from "./format";
import { bandForLevel } from "./zones";
import { levelFromInput } from "./xp";

export const STORAGE_KEY = meta.storageKey;

export type Faction = "A" | "H";

export type AppState = {
  lvlS: string;
  talented: string;
  build: Build;
  fac: Faction;
  band: string;
  xpInS: string;
  rate: string;
  diff: string;
  rested: boolean;
  fed: boolean;
};

const TALENTED = ["0", "1", "2", "3", "4", "5"] as const;
const RATES = ["1", "2", "3", "5"] as const;
const DIFFS = ["-4", "-3", "-2", "-1", "0", "1", "2", "3", "4"] as const;
const BAND_IDS = bands.map((band) => band.id);

export type MemoryStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function defaultState(): AppState {
  const defaults = character.defaults;
  const level = levelFromInput(defaults.lvlS);
  const talented = parseInt(defaults.talented, 10) || 0;
  return {
    lvlS: defaults.lvlS,
    talented: defaults.talented,
    build: fromOrder(availablePoints(level, talented)),
    fac: defaults.fac === "A" ? "A" : "H",
    band: defaults.band,
    xpInS: defaults.xpInS,
    rate: defaults.rate,
    diff: defaults.diff,
    rested: defaults.rested,
    fed: defaults.fed,
  };
}

function asString(value: unknown): string | undefined {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return undefined;
}

export function lenientState(value: unknown, base: AppState = defaultState()): AppState {
  if (!value || typeof value !== "object" || Array.isArray(value)) return base;
  const record = value as Record<string, unknown>;
  const lvlS = asString(record.lvlS) ?? base.lvlS;
  const build = "build" in record ? (cleanBuild(record.build) ?? base.build) : base.build;
  const facRaw = record.fac;
  return {
    lvlS,
    talented: oneOf(asString(record.talented), TALENTED, base.talented),
    build,
    fac: facRaw === "A" || facRaw === "H" ? facRaw : base.fac,
    band: oneOf(asString(record.band), BAND_IDS, base.band),
    xpInS: typeof record.xpInS === "string" ? record.xpInS : (asString(record.xpInS) ?? base.xpInS),
    rate: oneOf(asString(record.rate), RATES, base.rate),
    diff: oneOf(asString(record.diff), DIFFS, base.diff),
    rested: typeof record.rested === "boolean" ? record.rested : base.rested,
    fed: typeof record.fed === "boolean" ? record.fed : base.fed,
  };
}

export function loadState(storage: MemoryStorage): AppState {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return defaultState();
    if ("version" in parsed && (parsed as { version?: unknown }).version !== 1) return defaultState();
    return lenientState(parsed);
  } catch {
    return defaultState();
  }
}

export function saveState(state: AppState, storage: MemoryStorage): string | null {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...state }));
    return null;
  } catch {
    return "Der Browser hat den Stand nicht gespeichert (localStorage blockiert).";
  }
}

export function exportJson(state: AppState, savedAt?: string): string {
  return JSON.stringify({ version: 1, ...(savedAt ? { savedAt } : {}), ...state }, null, 2);
}

export type ImportResult =
  | { ok: true; state: AppState; message: string }
  | { ok: false; message: string };

export function importJson(raw: string, current: AppState): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw.trim());
  } catch {
    return { ok: false, message: "Das ist kein gültiges JSON." };
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, message: "Der Stand muss ein JSON-Objekt sein." };
  }
  const record = parsed as Record<string, unknown>;
  if ("version" in record && record.version !== 1) {
    return { ok: false, message: "Unbekannte Stand-Version. Erwartet wird Version 1." };
  }
  if ("build" in record) {
    const unknown = unknownTalentNames(record.build);
    if (unknown.length > 0) {
      return { ok: false, message: `Unbekannte Talente: ${unknown.join(", ")}.` };
    }
    if (cleanBuild(record.build) === null) {
      return { ok: false, message: "Der Talentbuild ist ungültig und wurde nicht übernommen." };
    }
  }
  if ("fac" in record && record.fac !== "A" && record.fac !== "H") {
    return { ok: false, message: "Fraktion muss H oder A sein." };
  }
  if ("band" in record && !BAND_IDS.includes(String(record.band))) {
    return { ok: false, message: "Unbekanntes Levelband." };
  }
  if ("talented" in record && !TALENTED.includes(String(record.talented) as (typeof TALENTED)[number])) {
    return { ok: false, message: "Talented muss ein Rang von 0 bis 5 sein." };
  }
  if ("rate" in record && !RATES.includes(String(record.rate) as (typeof RATES)[number])) {
    return { ok: false, message: "Unbekannte XP-Rate." };
  }
  if ("diff" in record && !DIFFS.includes(String(record.diff) as (typeof DIFFS)[number])) {
    return { ok: false, message: "Unbekannte Mob-Differenz." };
  }
  if ("rested" in record && typeof record.rested !== "boolean") {
    return { ok: false, message: "Erholt muss true oder false sein." };
  }
  if ("fed" in record && typeof record.fed !== "boolean") {
    return { ok: false, message: "Satt-Buff muss true oder false sein." };
  }
  if ("lvlS" in record && asString(record.lvlS) === undefined) {
    return { ok: false, message: "Level muss eine Zahl sein." };
  }
  if ("xpInS" in record && typeof record.xpInS !== "string" && asString(record.xpInS) === undefined) {
    return { ok: false, message: "XP im aktuellen Level muss eine Zahl sein." };
  }

  const next = lenientState(record, current);
  if ("lvlS" in record && !("band" in record)) {
    const parsedLevel = parseInt(next.lvlS, 10);
    if (!Number.isNaN(parsedLevel)) next.band = bandForLevel(Math.max(1, Math.min(60, parsedLevel)));
  }
  if ("xpInS" in record && typeof record.xpInS !== "string") next.xpInS = asString(record.xpInS) ?? current.xpInS;
  return { ok: true, state: next, message: "Stand importiert." };
}

export function withLevel(state: AppState, lvlS: string): AppState {
  const parsed = parseInt(lvlS, 10);
  const band = Number.isNaN(parsed) ? state.band : bandForLevel(Math.max(1, Math.min(60, parsed)));
  return { ...state, lvlS, band };
}
