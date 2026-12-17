import { bands, grindRows, zones } from "../data";
import type { Band, GrindRow, Zone } from "../data";

export function bandById(id: string): Band {
  return bands.find((band) => band.id === id) ?? bands[1];
}

export function bandForLevel(level: number): string {
  const clamped = Math.max(1, Math.min(60, level));
  if (clamped < 30) return "1";
  if (clamped < 40) return "30";
  if (clamped < 50) return "40";
  return "50";
}

export function clientRange(label: string): [number, number] {
  const match = label.match(/(\d+)(?:–(\d+))?/);
  if (!match) return [0, 0];
  const start = parseInt(match[1], 10);
  return [start, match[2] ? parseInt(match[2], 10) : start];
}

export function zoneTitle(zone: Zone): string {
  return zone.en === zone.de ? zone.en : `${zone.de} · ${zone.en}`;
}

export function zonesInBand(faction: "A" | "H", bandId: string): Zone[] {
  const band = bandById(bandId);
  return zones.filter((zone) => {
    const hub = faction === "A" ? zone.hubAlliance : zone.hubHorde;
    if (hub === null) return false;
    const [start, end] = clientRange(zone.clientBand);
    return start < band.hi && end >= band.lo && !(end === band.lo && band.lo > 1 && start < band.lo);
  });
}

export function grindInBand(bandId: string): GrindRow[] {
  const band = bandById(bandId);
  return grindRows.filter((row) => row.level >= band.lo && row.level < band.hi);
}

export function placeUnrecorded(place: string): boolean {
  return place.startsWith("Ort nicht");
}
