import type { MapRegion } from "./types";

/**
 * Stations on the wasteland map (drawn in code by the client's MapPanel).
 * The journey follows the story: each region hosts two chapters of boss
 * fights and is revealed once the hero reaches its first chapter.
 * Coordinates are percent of the map board (node centers).
 */
export const MAP_REGIONS = [
  {
    id: "oede-lager",
    nameDe: "Öde-Lager",
    nameEn: "Wasteland Camp",
    blurbDe:
      "Ein knisterndes Lagerfeuer in der Asche. Sammler und Flüchtlinge tauschen hier Mneme-Scherben und Warnungen.",
    blurbEn:
      "A crackling fire in the ash. Gatherers and refugees trade Mneme shards and warnings here.",
    xPct: 14,
    yPct: 72,
    chapters: [1, 2],
    icon: "camp",
  },
  {
    id: "bruchland",
    nameDe: "Bruchland",
    nameEn: "Shatterland",
    blurbDe:
      "Zersplitterte Klippen aus einer untergegangenen Epoche. Hier bricht die Erde unter dem Gewicht verlorener Königreiche.",
    blurbEn:
      "Shattered cliffs from a fallen epoch. Here the earth breaks under the weight of lost kingdoms.",
    xPct: 31,
    yPct: 34,
    chapters: [3, 4],
    icon: "cliffs",
  },
  {
    id: "gewoelbe",
    nameDe: "Das Verborgene Gewölbe",
    nameEn: "The Hidden Vault",
    blurbDe:
      "Ein ruinöses Portal im Herzen der Öde. Dahinter lagern Siegel und Erinnerungen, die die Realität noch zusammenhalten.",
    blurbEn:
      "A ruinous portal at the heart of the waste. Beyond it lie seals and memories that still hold reality together.",
    xPct: 50,
    yPct: 64,
    chapters: [5, 6],
    icon: "vault",
  },
  {
    id: "schrein",
    nameDe: "Schrein der Stille",
    nameEn: "Shrine of Silence",
    blurbDe:
      "Ein verwitterter Tempel, in dem selbst die Lethe einen Moment innehält. Die Glyphen flüstern von vergessenen Eiden.",
    blurbEn:
      "A weathered temple where even the Lethe pauses. The glyphs whisper of forgotten oaths.",
    xPct: 69,
    yPct: 28,
    chapters: [7, 8],
    icon: "shrine",
  },
  {
    id: "nebelhort",
    nameDe: "Nebelhort",
    nameEn: "Mistkeep",
    blurbDe:
      "Wo der Nebel am dichtesten ist, endet die Chronik. Was hier vergessen wurde, wollte nie gefunden werden.",
    blurbEn:
      "Where the mist is thickest, the chronicle ends. What was forgotten here never wished to be found.",
    xPct: 86,
    yPct: 66,
    chapters: [9, 10],
    icon: "mist",
  },
] as const satisfies readonly MapRegion[];

export const DEFAULT_MAP_REGION_ID = "oede-lager" as const;

export function getMapRegion(id: string): MapRegion | null {
  return MAP_REGIONS.find((region) => region.id === id) ?? null;
}

const LAST_REGION: MapRegion = MAP_REGIONS[MAP_REGIONS.length - 1] ?? MAP_REGIONS[0];

/** Region whose chapter range contains `chapter` (clamped to the map). */
export function getMapRegionForChapter(chapter: number): MapRegion {
  const found = MAP_REGIONS.find(
    (region) => chapter >= region.chapters[0] && chapter <= region.chapters[1],
  );
  return found ?? LAST_REGION;
}
