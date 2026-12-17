import { feralOrder, talents, trees } from "../data";
import type { Talent } from "../data";

export type Build = Record<string, number>;

const byName = new Map<string, Talent>(talents.map((talent) => [talent.name, talent]));

export function talentByName(name: string): Talent | undefined {
  return byName.get(name);
}

export function treeShort(treeId: string): string {
  return trees.find((tree) => tree.id === treeId)?.short ?? treeId;
}

export function spentIn(build: Build, treeId: string): number {
  return talents
    .filter((talent) => talent.tree === treeId)
    .reduce((sum, talent) => sum + (build[talent.name] || 0), 0);
}

export function spentAll(build: Build): number {
  return talents.reduce((sum, talent) => sum + (build[talent.name] || 0), 0);
}

export function valid(build: Build): boolean {
  for (const talent of talents) {
    const rank = build[talent.name] || 0;
    if (!rank) continue;
    if (rank > talent.max || rank < 0) return false;
    const below = talents
      .filter((other) => other.tree === talent.tree && other.tier < talent.tier)
      .reduce((sum, other) => sum + (build[other.name] || 0), 0);
    if (below < 5 * talent.tier) return false;
    if (talent.requires) {
      const prerequisite = byName.get(talent.requires);
      if (!prerequisite || (build[talent.requires] || 0) < prerequisite.max) return false;
    }
  }
  return true;
}

export function fromOrder(count: number): Build {
  const build: Build = {};
  feralOrder.slice(0, count).forEach((name) => {
    build[name] = (build[name] || 0) + 1;
  });
  return build;
}

export function availablePoints(level: number, talented: number): number {
  return Math.max(0, Math.min(51, level - 9 + talented));
}

export function cleanBuild(value: unknown): Build | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  const build: Build = {};
  for (const talent of talents) {
    const rank = record[talent.name];
    if (typeof rank === "number" && Number.isInteger(rank) && rank > 0) {
      build[talent.name] = Math.min(rank, talent.max);
    }
  }
  return valid(build) ? build : null;
}

export function unknownTalentNames(value: unknown): string[] {
  if (!value || typeof value !== "object" || Array.isArray(value)) return [];
  return Object.keys(value).filter((name) => !byName.has(name));
}

export type PointOutcome = { build: Build; message: string; tone: "ok" | "warn" };

export function addPoint(build: Build, name: string, avail: number): PointOutcome {
  const talent = byName.get(name);
  const current = build[name] || 0;
  if (!talent) return { build, message: `${name} ist kein bekanntes Talent.`, tone: "warn" };
  if (current >= talent.max) {
    return { build, message: `${name} ist schon voll (${talent.max}/${talent.max}).`, tone: "warn" };
  }
  const next: Build = { ...build, [name]: current + 1 };
  if (spentAll(next) > avail) {
    const spent = spentAll(build);
    return {
      build,
      message: `Kein freier Talentpunkt: ${spent} von ${avail} verteilt. Erst mit „−“ einen Punkt entfernen oder das Level erhöhen.`,
      tone: "warn",
    };
  }
  if (!valid(next)) {
    const requirement = talent.requires ? `braucht ${talent.requires} (voll) und ` : "braucht ";
    return {
      build,
      message: `${name} ist noch gesperrt: ${requirement}${5 * talent.tier} Punkte in diesem Baum.`,
      tone: "warn",
    };
  }
  return { build: next, message: "", tone: "ok" };
}

export function removePoint(build: Build, name: string): PointOutcome {
  if (!(build[name] || 0)) return { build, message: "", tone: "ok" };
  const next: Build = { ...build };
  const rank = (next[name] || 0) - 1;
  if (rank <= 0) delete next[name];
  else next[name] = rank;
  if (!valid(next)) {
    return {
      build,
      message: `${name} lässt sich nicht entfernen: Talente darüber bauen darauf auf. Erst die höheren Talente entfernen.`,
      tone: "warn",
    };
  }
  return { build: next, message: "", tone: "ok" };
}

export function canAdd(build: Build, name: string, avail: number): boolean {
  const next: Build = { ...build, [name]: (build[name] || 0) + 1 };
  return spentAll(next) <= avail && valid(next);
}

export type OrderRow = {
  point: number;
  name: string;
  rank: number;
  max: number;
  tree: string;
  reachLvl: number;
};

export function orderRows(talented: number): OrderRow[] {
  return feralOrder
    .map((name, index) => {
      const point = index + 1;
      const rank = feralOrder.slice(0, point).filter((entry) => entry === name).length;
      const talent = byName.get(name);
      return {
        point,
        name,
        rank,
        max: talent ? talent.max : 0,
        tree: talent ? treeShort(talent.tree) : "",
        reachLvl: Math.max(point + 9 - talented, 1),
      };
    })
    .filter((row) => row.reachLvl >= 32);
}
