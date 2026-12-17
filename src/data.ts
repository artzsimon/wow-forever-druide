import characterFile from "../data/character.json";
import copyFile from "../data/copy.json";
import grindFile from "../data/grind.json";
import metaFile from "../data/meta.json";
import talentsFile from "../data/talents.json";
import xpFile from "../data/xp.json";
import zonesFile from "../data/zones.json";

export const character = characterFile;
export const copy = copyFile;
export const grindRows = grindFile.rows;
export const meta = metaFile;
export const talents = talentsFile.talents;
export const trees = talentsFile.trees;
export const feralOrder = talentsFile.feralOrder;
export const xpToNext = xpFile.toNext;
export const statedTotalTo60 = xpFile.statedTotalTo60;
export const bands = zonesFile.bands;
export const zones = zonesFile.zones;

export type Talent = (typeof talents)[number];
export type Zone = (typeof zones)[number];
export type Band = (typeof bands)[number];
export type GrindRow = (typeof grindRows)[number];
