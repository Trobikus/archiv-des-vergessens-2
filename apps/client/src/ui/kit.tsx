import type { I18nKey } from "@adv/content";
import { formatAmount } from "@adv/core";
import type { ComponentChildren } from "preact";

import type { ResourcesState } from "../state/game-state";

/** Resource ids that appear in recipe / upgrade cost tables. */
const COST_LABEL_KEY: Record<string, I18nKey> = {
  particles: "resource.particles",
  mneme: "resource.mneme",
  mnemeFragmente: "resource.mneme",
  relics: "resource.relics",
  artifacts: "resource.artifacts",
  memoryDust: "resource.memoryDust",
  dust: "resource.memoryDust",
};

const COST_HELD: Record<string, (r: ResourcesState) => bigint> = {
  particles: (r) => r.particles,
  mneme: (r) => r.mnemeFragmente,
  mnemeFragmente: (r) => r.mnemeFragmente,
  relics: (r) => r.relics,
  artifacts: (r) => r.artifacts,
  memoryDust: (r) => r.memoryDust,
  dust: (r) => r.memoryDust,
};

type Translate = (key: I18nKey) => string;

/** Cost as readable chips; a chip turns red when the player cannot pay it. */
export function CostChips({
  cost,
  resources,
  t,
}: {
  readonly cost: Readonly<Record<string, number>>;
  readonly resources: ResourcesState;
  readonly t: Translate;
}) {
  const entries = Object.entries(cost);
  if (entries.length === 0) {
    return null;
  }
  return (
    <ul class="ui-costs">
      {entries.map(([key, amount]) => {
        const labelKey = COST_LABEL_KEY[key];
        const held = COST_HELD[key]?.(resources);
        const short = held !== undefined && held < BigInt(amount);
        return (
          <li
            key={key}
            class={short ? "ui-cost is-short" : "ui-cost"}
            data-resource={key}
          >
            <span class="ui-cost__amount">{formatAmount(amount)}</span>
            <span class="ui-cost__label">
              {labelKey !== undefined ? t(labelKey) : key}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** True when every cost entry can be paid from the given resources. */
export function canAfford(
  cost: Readonly<Record<string, number>>,
  resources: ResourcesState,
): boolean {
  return Object.entries(cost).every(([key, amount]) => {
    const held = COST_HELD[key]?.(resources);
    return held === undefined || held >= BigInt(amount);
  });
}

/** Thin gold progress bar (0–100). */
export function Meter({
  pct,
  label,
  tone = "gold",
}: {
  readonly pct: number;
  readonly label?: string;
  readonly tone?: "gold" | "hero" | "boss";
}) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <span
      class={`ui-meter ui-meter--${tone}`}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
      aria-label={label}
    >
      <span style={{ width: `${String(clamped)}%` }} />
    </span>
  );
}

/** Panel header: title plus an optional summary line on the right. */
export function PanelHead({
  title,
  aside,
}: {
  readonly title: string;
  readonly aside?: ComponentChildren;
}) {
  return (
    <header class="ui-head">
      <h2 class="game__heading">{title}</h2>
      {aside !== undefined ? <div class="ui-head__aside">{aside}</div> : null}
    </header>
  );
}

/** Small labelled number (stat tile). */
export function StatTile({
  label,
  value,
  children,
}: {
  readonly label: string;
  readonly value: ComponentChildren;
  readonly children?: ComponentChildren;
}) {
  return (
    <div class="ui-tile">
      <span class="ui-tile__label">{label}</span>
      <span class="ui-tile__value">{value}</span>
      {children}
    </div>
  );
}
