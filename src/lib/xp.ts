import { statedTotalTo60, xpToNext } from "../data";

export function zd(level: number): number {
  if (level <= 7) return 5;
  if (level <= 9) return 6;
  if (level <= 11) return 7;
  if (level <= 15) return 8;
  if (level <= 19) return 9;
  if (level <= 29) return 11;
  if (level <= 39) return 12;
  if (level <= 44) return 13;
  if (level <= 49) return 14;
  if (level <= 54) return 15;
  if (level <= 59) return 16;
  return 17;
}

export function gray(level: number): number {
  if (level <= 5) return 0;
  if (level <= 39) return level - 5 - Math.floor(level / 10);
  return level - 1 - Math.floor(level / 5);
}

export function killXp(level: number, diff: number): number {
  if (diff === 0) return 45 + 5 * level;
  if (diff > 0) return Math.round((45 + 5 * level) * (1 + 0.05 * Math.min(diff, 4)));
  const mob = level + diff;
  if (mob < 1 || mob <= gray(level)) return 0;
  return Math.round((45 + 5 * mob) * (1 - -diff / zd(level)));
}

export const cumulative: number[] = xpToNext.reduce<number[]>((acc, value, index) => {
  acc.push(acc[index] + value);
  return acc;
}, [0]);

export function levelFromInput(lvlS: string): number {
  return Math.max(1, Math.min(60, parseInt(lvlS, 10) || 1));
}

export type Calc = {
  rest: number;
  next: number;
  to60: number;
  per: number;
  killsNext: number;
  killsTo60: number;
  diff: number;
  xpIn: number;
};

export function computeCalc(
  level: number,
  xpInS: string,
  rate: string,
  diffS: string,
  rested: boolean,
  fed: boolean,
): Calc {
  const mult = parseFloat(rate) * (rested ? 2 : 1) * (fed ? 1.05 : 1);
  const diff = parseInt(diffS, 10);
  const xpIn = Math.max(0, Math.min(level < 60 ? xpToNext[level - 1] - 1 : 0, parseInt(xpInS, 10) || 0));
  const killsFor = (at: number, need: number): number => {
    const each = killXp(at, diff) * mult;
    return each > 0 ? Math.ceil(need / each) : 0;
  };
  if (level >= 60) {
    return { rest: 0, next: 0, to60: 0, per: 0, killsNext: 0, killsTo60: 0, diff, xpIn };
  }
  let to60 = 0;
  for (let at = level; at <= 59; at += 1) {
    to60 += killsFor(at, at === level ? xpToNext[at - 1] - xpIn : xpToNext[at - 1]);
  }
  return {
    rest: cumulative[59] - cumulative[level - 1] - xpIn,
    next: xpToNext[level - 1] - xpIn,
    to60,
    per: Math.round(killXp(level, diff) * mult),
    killsNext: killsFor(level, xpToNext[level - 1] - xpIn),
    killsTo60: to60,
    diff,
    xpIn,
  };
}

export type BandKill = { label: string; xp: number; perFrom: number; perTo: number; kills: number };

export function bandKills(rate: string, diffS: string, rested: boolean, fed: boolean): BandKill[] {
  const mult = parseFloat(rate) * (rested ? 2 : 1) * (fed ? 1.05 : 1);
  const diff = parseInt(diffS, 10);
  const spans: [number, number][] = [
    [1, 10],
    [10, 20],
    [20, 30],
    [30, 40],
    [40, 50],
    [50, 60],
  ];
  return spans.map(([from, to]) => {
    let xp = 0;
    let kills = 0;
    for (let level = from; level < to; level += 1) {
      const need = xpToNext[level - 1];
      xp += need;
      const each = killXp(level, diff) * mult;
      if (each > 0) kills += Math.ceil(need / each);
    }
    return {
      label: `${from}–${to}`,
      xp,
      perFrom: Math.round(killXp(from, diff) * mult),
      perTo: Math.round(killXp(to - 1, diff) * mult),
      kills,
    };
  });
}

export type LevelRow = { level: number; xp: number | null; total: number; per: number; kills: number };

export function levelRows(rate: string, diffS: string, rested: boolean, fed: boolean): LevelRow[] {
  const mult = parseFloat(rate) * (rested ? 2 : 1) * (fed ? 1.05 : 1);
  const diff = parseInt(diffS, 10);
  const rows: LevelRow[] = xpToNext.map((xp, index) => {
    const level = index + 1;
    const per = Math.round(killXp(level, diff) * mult);
    const each = killXp(level, diff) * mult;
    return { level, xp, total: cumulative[index], per, kills: each > 0 ? Math.ceil(xp / each) : 0 };
  });
  rows.push({ level: 60, xp: null, total: cumulative[59], per: 0, kills: 0 });
  return rows;
}

export function equalLevelSeries(): { label: string; value: number }[] {
  return xpToNext.map((xp, index) => {
    const level = index + 1;
    return {
      label: [1, 12, 24, 36, 48, 59].includes(level) ? String(level) : "",
      value: Math.ceil(xp / (45 + 5 * level)),
    };
  });
}

export function totalTo60(): number {
  return cumulative[59];
}

export function totalMatchesStatement(): boolean {
  return cumulative[59] === statedTotalTo60;
}
