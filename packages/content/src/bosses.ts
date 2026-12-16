import type { StoryBoss } from "./types";

/** Mirrors `CONFIG.STORY` in @adv/sim. */
const STORY_LAYOUT = {
  MAX_CHAPTERS: 10,
  FIGHTS_PER_CHAPTER: 10,
} as const;

export const BOSS_NAMES = [
  "Verlorener Schatten",
  "Gedankenwandler",
  "Nebelkreatur",
  "Staubgeist",
  "Fragment der Erinnerung",
  "Phantom des Archivs",
  "Rastloser Wächter",
  "Dunkles Echo"
] as const;

/**
 * Fixed names for the eight regular fights of each chapter (fights 5 and 10
 * are the named chapter bosses). Themed after the map region of the chapter.
 */
export const CHAPTER_FIGHT_NAMES: readonly (readonly string[])[] = [
  // 1–2 Öde-Lager
  ["Aschekriecher", "Hungriger Staubgeist", "Lagerplünderer", "Verlorener Schatten",
    "Dürrewächter", "Glutfresser", "Rostiger Späher", "Echo im Sand"],
  ["Sandsturm-Phantom", "Knochensammler", "Verdorrter Hüter", "Splitterläufer",
    "Mahnmal-Wächter", "Gebrochener Söldner", "Wüstenmahr", "Aschenrufer"],
  // 3–4 Bruchland
  ["Rissgänger", "Gedankenwandler", "Scherbenbestie", "Bruchlandwolf",
    "Splitterhexe", "Verdrehter Golem", "Spaltenkriecher", "Obsidianwache"],
  ["Seelenflut-Reiter", "Gezeitengeist", "Bruchstein-Koloss", "Tränenwandler",
    "Kristallschwinge", "Flutbeschwörer", "Strudelphantom", "Bleicher Fährmann"],
  // 5–6 Das Verborgene Gewölbe
  ["Gewölbewächter", "Rostdrohne", "Phantom des Archivs", "Siegelbrecher",
    "Kupferspinne", "Eiserner Torhüter", "Verschlüsselter Schemen", "Kettengeist"],
  ["Kabelschlange", "Dämmerungsautomat", "Defekter Konstrukt", "Funkenbestie",
    "Stahlskarabäus", "Verschrotteter Titan", "Signalgeist", "Ölschatten"],
  // 7–8 Schrein der Stille
  ["Schweigender Mönch", "Fragment der Erinnerung", "Stille Wächterin", "Kerzengeist",
    "Gebetsechos", "Verhüllter Pilger", "Glockenphantom", "Schreinhüter"],
  ["Nachtfalter der Stille", "Seufzerschatten", "Vergessene Novizin", "Mondlicht-Echo",
    "Traumweber", "Gesichtsloser Diener", "Schlafwandler", "Hauch des Nichts"],
  // 9–10 Nebelhort
  ["Nebelkreatur", "Dunkles Echo", "Rastloser Wächter", "Nebelreißer",
    "Grauer Herold", "Chronistendiener", "Schicksalsfaden", "Leerenbrut"],
  ["Sternenstaub-Golem", "Stasiswächter", "Weltenfresser", "Architektenschatten",
    "Götterecho", "Kronwächter", "Bewusstseinssplitter", "Letzter Zweifel"],
];

export const CHAPTER_BOSSES = [
  {
    name: "Rastloses Echo von Eldoria",
    items: [
      "Bruchstück der Gläsernen Ära"
    ]
  },
  {
    name: "Malakor, der gefallene Erste (Obsidiantitan)",
    items: [
      "Sternenlicht-Klinge des Hüters"
    ]
  },
  {
    name: "Schattenreiter der Seelenfluten",
    items: [
      "Seelenfänger-Amulett"
    ]
  },
  {
    name: "Aurelia, das schweigende Meer (Kristallträne)",
    items: [
      "Ring der unendlichen Gezeiten"
    ]
  },
  {
    name: "Eisernes Abwehrprogramm Alpha",
    items: [
      "Schattenstahl-Klinge"
    ]
  },
  {
    name: "Goliath-7, Die kybernetische Dämmerung",
    items: [
      "Rostplatte der Techno-Endzeit"
    ]
  },
  {
    name: "Der Namenlose Archivar",
    items: [
      "Zerrissenes Foliantenblatt"
    ]
  },
  {
    name: "Nyx, Herrin des sanften Vergessens",
    items: [
      "Dunkler Reif des Nichts"
    ]
  },
  {
    name: "Der Archivar der Ersten Dynastie",
    items: [
      "Inschrift-Schwert des Ur-Zirkels"
    ]
  },
  {
    name: "Die Chronistin des Schmerzes",
    items: [
      "Gewebte Chronisten-Robe"
    ]
  },
  {
    name: "Wächter der reinen Aethel-Mneme",
    items: [
      "Lichtbringer-Amulett"
    ]
  },
  {
    name: "Der Erinnerungssammler von Valanis",
    items: [
      "Reif der Ewigen Reue"
    ]
  },
  {
    name: "Der Erste Mnemoniker",
    items: [
      "Urahnen-Klinge der Ersten"
    ]
  },
  {
    name: "Die Urerinnerung des Kosmos",
    items: [
      "Sterne-Garnierte Ur-Plattenrüstung"
    ]
  },
  {
    name: "Der Ewige Wächter der Stasis",
    items: [
      "Amulett der Stillstehenden Zeit"
    ]
  },
  {
    name: "Die Unendliche Leere",
    items: [
      "Band der ewigen Stille"
    ]
  },
  {
    name: "Der Große Architekt des Archivs",
    items: [
      "Entwurfs-Klinge der Realität"
    ]
  },
  {
    name: "Die Gestalterin des Schicksalsfadens",
    items: [
      "Schicksalsweber-Gewand"
    ]
  },
  {
    name: "Der Vergessene Gott (Urahn des Glaubens)",
    items: [
      "Heilige Klinge der Götterdämmerung",
      "Urmacht-Brustplatte"
    ]
  },
  {
    name: "Die Letzte Mneme (Krone der Schöpfung)",
    items: [
      "Krone des Kollektiven Bewusstseins"
    ]
  }
] as const;

export function generateStoryBosses(): readonly StoryBoss[] {
  const bosses: StoryBoss[] = [];
  let globalId = 1;
  const maxChapters = STORY_LAYOUT.MAX_CHAPTERS;
  const fightsPerChapter = STORY_LAYOUT.FIGHTS_PER_CHAPTER;

  for (let chap = 1; chap <= maxChapters; chap += 1) {
    // v2 balancing (ADR 0004): v1 grew ×1.6 HP / ×1.4 attack per chapter,
    // which outran any hero growth by chapter 5.
    const baseHp = 40 * Math.pow(1.35, chap - 1);
    const baseAtk = 6 * Math.pow(1.25, chap - 1);
    const baseDef = 2 * Math.pow(1.25, chap - 1);
    const fightNames = CHAPTER_FIGHT_NAMES[chap - 1] ?? BOSS_NAMES;
    let regularIndex = 0;

    for (let fight = 1; fight <= fightsPerChapter; fight += 1) {
      const isMidBoss = fight === 5;
      const isEndBoss = fight === 10;
      let name = BOSS_NAMES[0] as string;
      if (!isMidBoss && !isEndBoss) {
        name = fightNames[regularIndex] ?? name;
        regularIndex += 1;
      }
      let items: readonly string[] = [];

      if (isMidBoss) {
        const chapterBoss = CHAPTER_BOSSES[(chap - 1) * 2];
        if (chapterBoss) {
          name = chapterBoss.name;
          items = chapterBoss.items;
        }
      } else if (isEndBoss) {
        const chapterBoss = CHAPTER_BOSSES[(chap - 1) * 2 + 1];
        if (chapterBoss) {
          name = chapterBoss.name;
          items = chapterBoss.items;
        }
      }

      const multiplier = 1 + fight * 0.1;
      const chapterExpScaling = Math.pow(1.25, chap - 1);
      bosses.push({
        id: globalId,
        name,
        chapter: chap,
        hp: Math.floor(
          baseHp * multiplier * (isEndBoss ? 2 : isMidBoss ? 1.5 : 1),
        ),
        attack: Math.floor(
          baseAtk * multiplier * (isEndBoss ? 1.5 : isMidBoss ? 1.2 : 1),
        ),
        defense: Math.floor(
          baseDef * multiplier * (isEndBoss ? 1.5 : isMidBoss ? 1.2 : 1),
        ),
        reward: {
          exp: Math.floor(
            20 * chap * chapterExpScaling * multiplier * (isEndBoss ? 3 : 1),
          ),
          particles: Math.floor(
            25 * chap * Math.pow(1.4, chap - 1) * multiplier *
              (isEndBoss ? 3 : isMidBoss ? 2 : 1),
          ),
          artifacts: isEndBoss ? chap + 1 : isMidBoss ? chap : 0,
          items,
        },
      });
      globalId += 1;
    }
  }

  return bosses;
}

export const STORY_BOSSES = generateStoryBosses();
