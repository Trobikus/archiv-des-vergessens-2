import { getHeroClass, type I18nKey } from "@adv/content";
import type { StatKey } from "@adv/sim";

import type { GameSession } from "../../services/game-session";
import type { EquipmentState, InventoryItem } from "../../state/game-state";
import { Meter, StatTile } from "../kit";
import { TipBubble } from "../Tip";
import { useStore } from "../useStore";
import { useId } from "preact/hooks";

export type HeroSubTab = "stats" | "inventory" | "equipment";

type Props = {
  readonly session: GameSession;
  readonly subTab: HeroSubTab;
};

const STATS: readonly StatKey[] = ["attack", "defense", "agility", "stamina"];

const STAT_LABEL_KEY: Record<StatKey, I18nKey> = {
  attack: "hero.atk",
  defense: "hero.def",
  agility: "hero.agi",
  stamina: "hero.sta",
};

const STAT_TIP_KEY: Record<StatKey, I18nKey> = {
  attack: "hero.statTip.attack",
  defense: "hero.statTip.defense",
  agility: "hero.statTip.agility",
  stamina: "hero.statTip.stamina",
};

const SLOT_LABEL_KEY: Record<keyof EquipmentState, I18nKey> = {
  weapon: "hero.slot.weapon",
  shield: "hero.slot.shield",
  helmet: "hero.slot.helmet",
  shoulders: "hero.slot.shoulders",
  armor: "hero.slot.armor",
  gloves: "hero.slot.gloves",
  belt: "hero.slot.belt",
  boots: "hero.slot.boots",
  amulet: "hero.slot.amulet",
  ring: "hero.slot.ring",
  ring2: "hero.slot.ring2",
};

const RARITY_LABEL_KEY: Record<
  "common" | "uncommon" | "rare" | "epic" | "legendary",
  I18nKey
> = {
  common: "hero.rarity.common",
  uncommon: "hero.rarity.uncommon",
  rare: "hero.rarity.rare",
  epic: "hero.rarity.epic",
  legendary: "hero.rarity.legendary",
};

type SlotId = keyof EquipmentState;

/** Slots the forge crafts directly; the rest come from random recipes or loot. */
const FORGE_SLOTS: ReadonlySet<SlotId> = new Set([
  "weapon",
  "armor",
  "amulet",
  "ring",
  "ring2",
]);

/** Paper-doll layout: armour column, weapon hands, jewellery column. */
const DOLL_LEFT: readonly SlotId[] = [
  "helmet",
  "shoulders",
  "armor",
  "gloves",
  "boots",
];
const DOLL_HANDS: readonly SlotId[] = ["weapon", "shield"];
const DOLL_RIGHT: readonly SlotId[] = ["amulet", "ring", "ring2", "belt"];

function formatPct(value: number): string {
  return `${value.toFixed(1)}%`;
}

function itemStatLines(
  item: InventoryItem,
  t: (key: I18nKey) => string,
): string[] {
  return STATS.filter((stat) => item.stats[stat] > 0).map(
    (stat) => `+${String(item.stats[stat])} ${t(STAT_LABEL_KEY[stat])}`,
  );
}

function slotLabelKey(slot: string): I18nKey {
  if (Object.prototype.hasOwnProperty.call(SLOT_LABEL_KEY, slot)) {
    return SLOT_LABEL_KEY[slot as keyof EquipmentState];
  }
  return "hero.slot.weapon";
}

type ItemRarityKey = keyof typeof RARITY_LABEL_KEY;

function rarityLabelKey(rarity: string): I18nKey {
  if (Object.prototype.hasOwnProperty.call(RARITY_LABEL_KEY, rarity)) {
    return RARITY_LABEL_KEY[rarity as ItemRarityKey];
  }
  return "hero.rarity.common";
}

function ItemTooltip({
  item,
  t,
}: {
  readonly item: InventoryItem;
  readonly t: (key: I18nKey) => string;
}) {
  const lines = itemStatLines(item, t);
  return (
    <span class="tip__bubble" role="tooltip">
      <strong class={`tip__title rarity--${item.rarity}`}>{item.name}</strong>
      <span>
        {t(rarityLabelKey(item.rarity))} · {t(slotLabelKey(item.slot))}
      </span>
      <span>
        {t("hero.itemLevel")} {String(item.level)}
      </span>
      {lines.length === 0
        ? null
        : lines.map((line) => <span key={line}>{line}</span>)}
    </span>
  );
}

export function HeroPanel({ session, subTab }: Props) {
  const state = useStore(session.store);
  const t = (key: I18nKey): string => session.i18n.translate(key);
  const attrs = session.hero.getAttributes();
  const combat = session.hero.getCombatStats();
  const hero = state.hero;
  const ring2TipId = useId();
  const xpPct =
    hero.expToNext > 0 ? (hero.experience / hero.expToNext) * 100 : 0;

  const ring2Locked = !state.challenges.pacifistUnlocked;
  const heroClass = getHeroClass(hero.avatar);
  const renderSlot = (slot: SlotId) => {
    const item = hero.equipment[slot];
    const emptyRing2Tip = slot === "ring2" && item === null && ring2Locked;
    const filled = item !== null;
    return (
      <li
        key={slot}
        class={[
          "hero-slot",
          filled ? `hero-slot--filled rarity-edge--${item.rarity}` : "",
          filled || emptyRing2Tip ? "tip tip--below" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        tabIndex={emptyRing2Tip ? 0 : undefined}
        aria-describedby={emptyRing2Tip ? ring2TipId : undefined}
        data-testid={`equip-slot-${slot}`}
      >
        <span class="hero__slot-label">{t(SLOT_LABEL_KEY[slot])}</span>
        {item === null ? (
          <span class="hero-slot__empty">
            {emptyRing2Tip
              ? t("hero.slotLocked")
              : t(FORGE_SLOTS.has(slot) ? "hero.emptyForge" : "hero.emptyLoot")}
          </span>
        ) : (
          <span class={`hero__item-name rarity--${item.rarity}`}>
            {item.name}
          </span>
        )}
        {item !== null ? (
          <>
            <span class="hero-slot__meta">
              {t("hero.itemLevel")} {String(item.level)}
            </span>
            <button
              type="button"
              class="game__btn game__btn--ghost hero-slot__btn"
              data-testid={`unequip-${slot}`}
              onClick={() => {
                session.hero.unequip(slot);
              }}
            >
              {t("hero.unequip")}
            </button>
            <ItemTooltip item={item} t={t} />
          </>
        ) : null}
        {emptyRing2Tip ? (
          <TipBubble id={ring2TipId} title={t("hero.slot.ring2")}>
            {t("hero.slotTip.ring2")}
          </TipBubble>
        ) : null}
      </li>
    );
  };

  return (
    <section class="panel hero-sheet" data-testid="hero-panel">
      <header class="hero-sheet__head">
        <span class="hero-sheet__crest" aria-hidden="true">
          <span>{String(hero.level)}</span>
        </span>
        <div class="hero-sheet__id">
          <h2 class="hero-sheet__name">{hero.name}</h2>
          <p class="hero-sheet__title">{hero.title}</p>
          {heroClass !== undefined ? (
            <p class="hero-sheet__perks" data-testid="hero-class-perks">
              {(state.settings.locale === "en"
                ? heroClass.perksEn
                : heroClass.perksDe
              ).join(" · ")}
            </p>
          ) : null}
        </div>
        <div class="hero-sheet__xp">
          <p class="hero-sheet__xp-label">
            <span>
              {t("hero.level")} {String(hero.level)}
            </span>
            <span>
              {t("hero.xp")} {String(hero.experience)}/{String(hero.expToNext)}
            </span>
          </p>
          <Meter pct={xpPct} label={t("hero.xp")} />
        </div>
        {hero.unspentStatPoints > 0 ? (
          <span class="hero-sheet__points" data-testid="hero-points">
            {t("hero.statPoints")}: <strong>{String(hero.unspentStatPoints)}</strong>
          </span>
        ) : null}
      </header>

      {subTab === "stats" ? (
        <div class="ui-sheet" data-testid="hero-stats">
          <section class="ui-section">
            <h3 class="ui-section__title">{t("hero.stats")}</h3>
            <div class="hero-attrs">
              {STATS.map((stat) => {
                const gearBonus = Object.values(hero.equipment)
                  .filter((piece): piece is InventoryItem => piece !== null)
                  .reduce((sum, piece) => sum + piece.stats[stat], 0);
                return (
                  <div key={stat} class="hero-attr tip tip--below">
                    <span class="hero-attr__label">
                      {t(STAT_LABEL_KEY[stat])}
                    </span>
                    <span class="hero-attr__value hero__stat-value">
                      {String(attrs[stat])}
                    </span>
                    <span class="hero-attr__parts">
                      {t("hero.baseStats")} {String(hero.baseStats[stat])} ·{" "}
                      {t("hero.spentStats")} {String(hero.spentStats[stat])} ·{" "}
                      {t("hero.gearStats")} {String(gearBonus)}
                    </span>
                    <button
                      type="button"
                      class="game__btn hero-attr__btn"
                      data-testid={`spend-${stat}`}
                      aria-label={`${t(STAT_LABEL_KEY[stat])} +1`}
                      disabled={hero.unspentStatPoints <= 0}
                      onClick={() => {
                        session.hero.spendStatPoint(stat);
                      }}
                    >
                      +1
                    </button>
                    <span class="tip__bubble" role="tooltip">
                      <strong class="tip__title">{t(STAT_LABEL_KEY[stat])}</strong>
                      <span>{t(STAT_TIP_KEY[stat])}</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </section>

          <section class="ui-section">
            <h3 class="ui-section__title">{t("hero.combatStats")}</h3>
            <div class="ui-tiles">
              <div class="tip tip--below">
                <StatTile label={t("hero.hp")} value={String(combat.maxHp)} />
                <span class="tip__bubble" role="tooltip">
                  100 + {t("hero.sta")}×10 + {t("hero.def")}×2
                </span>
              </div>
              <div class="tip tip--below">
                <StatTile
                  label={t("hero.crit")}
                  value={formatPct(combat.critChance)}
                />
                <span class="tip__bubble" role="tooltip">
                  min(80, 5 + {t("hero.agi")}×0.5)
                </span>
              </div>
              <div class="tip tip--below">
                <StatTile
                  label={t("hero.critDamage")}
                  value={formatPct(combat.critDamage)}
                />
                <span class="tip__bubble" role="tooltip">
                  150 + {t("hero.atk")}×0.5
                </span>
              </div>
              <div class="tip tip--below">
                <StatTile
                  label={t("hero.dodge")}
                  value={formatPct(combat.dodgeChance)}
                />
                <span class="tip__bubble" role="tooltip">
                  min(50, {t("hero.agi")}×0.25)
                </span>
              </div>
              <div class="tip tip--below">
                <StatTile
                  label={t("hero.damageReduction")}
                  value={formatPct(combat.damageReduction * 100)}
                />
                <span class="tip__bubble" role="tooltip">
                  {t("hero.def")} / ({t("hero.def")} + 100)
                </span>
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {subTab === "inventory" ? (
        <div class="hero__section" data-testid="hero-inventory">
          {hero.inventory.equipment.length === 0 ? (
            <p class="ui-empty">{t("hero.emptyInventory")}</p>
          ) : (
            <ul class="hero-items">
              {hero.inventory.equipment.map((item) => {
                const lines = itemStatLines(item, t);
                return (
                  <li
                    key={item.id}
                    class={`hero-item-card rarity-edge--${item.rarity}`}
                  >
                    <span class="hero__slot-label">
                      {t(slotLabelKey(item.slot))} · {t(rarityLabelKey(item.rarity))}
                    </span>
                    <span class={`hero__item-name rarity--${item.rarity}`}>
                      {item.name}
                    </span>
                    <span class="hero-slot__meta">
                      {t("hero.itemLevel")} {String(item.level)}
                    </span>
                    {lines.length > 0 ? (
                      <ul class="hero-item-card__stats">
                        {lines.map((line) => (
                          <li key={line}>{line}</li>
                        ))}
                      </ul>
                    ) : null}
                    <button
                      type="button"
                      class="game__btn"
                      data-testid={`equip-${item.id}`}
                      onClick={() => {
                        session.hero.equipFromInventory(item.id);
                      }}
                    >
                      {t("hero.equip")}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}

      {subTab === "equipment" ? (
        <div class="hero-doll" data-testid="hero-equipment">
          <ul class="hero-doll__col">{DOLL_LEFT.map(renderSlot)}</ul>
          <div class="hero-doll__center">
            <div class="hero-doll__figure" aria-hidden="true">
              <svg viewBox="0 0 120 220" width="120" height="220">
                <g
                  fill="none"
                  stroke="rgba(197,160,89,0.55)"
                  stroke-width="1.4"
                  stroke-linejoin="round"
                >
                  <circle cx="60" cy="30" r="18" />
                  <path d="M 30 70 Q 60 52 90 70 L 98 140 L 84 140 L 80 100 L 78 210 L 64 210 L 60 150 L 56 210 L 42 210 L 40 100 L 36 140 L 22 140 Z" />
                  <path d="M 44 54 L 60 120 L 76 54" stroke-opacity="0.5" />
                </g>
              </svg>
            </div>
            <ul class="hero-doll__hands">{DOLL_HANDS.map(renderSlot)}</ul>
          </div>
          <ul class="hero-doll__col">{DOLL_RIGHT.map(renderSlot)}</ul>
        </div>
      ) : null}
    </section>
  );
}
