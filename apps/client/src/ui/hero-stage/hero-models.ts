import type { HeroClassId } from "@adv/content";

/**
 * Which 3D model and clips each hero class uses on the character stage.
 * Files live in public/models/heroes (see README there for how to swap them).
 */
export type HeroModelSpec = {
  /** Path relative to the app base URL. */
  readonly file: string;
  /** Looping clip while the hero stands on the pedestal. */
  readonly idleClip: string;
  /** One-shot clip played when the class is picked or the hero is selected. */
  readonly gestureClip: string;
  /**
   * Class colour used when the model's texture cannot be loaded, so the hero
   * never shows up as a grey clay figure.
   */
  readonly fallbackColor: number;
};

export const HERO_MODELS: Readonly<Record<HeroClassId, HeroModelSpec>> = {
  light_warrior: {
    file: "models/heroes/light_warrior.glb",
    idleClip: "Idle",
    gestureClip: "1H_Melee_Attack_Slice_Diagonal",
    fallbackColor: 0xb8892f,
  },
  archmage: {
    file: "models/heroes/archmage.glb",
    idleClip: "Idle",
    gestureClip: "Spellcast_Raise",
    fallbackColor: 0x4b5fa8,
  },
  shadow_runner: {
    file: "models/heroes/shadow_runner.glb",
    idleClip: "Idle",
    gestureClip: "Dualwield_Melee_Attack_Slice",
    fallbackColor: 0x3f6b3a,
  },
  archive_keeper: {
    file: "models/heroes/archive_keeper.glb",
    idleClip: "Idle",
    gestureClip: "Block",
    fallbackColor: 0x8a4a2c,
  },
};

export function isHeroClassId(value: string): value is HeroClassId {
  return Object.prototype.hasOwnProperty.call(HERO_MODELS, value);
}
