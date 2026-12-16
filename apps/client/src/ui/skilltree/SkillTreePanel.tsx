import { TALENT_NODES, type I18nKey, type TalentNode } from "@adv/content";
import { useState } from "preact/hooks";

import type { GameSession } from "../../services/game-session";
import { PanelHead } from "../kit";
import { Tip } from "../Tip";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

const NODES = Object.values(TALENT_NODES) as readonly TalentNode[];
const NODE_MAP = TALENT_NODES as Record<string, TalentNode>;

/** Half the size of the drawn tree (talent coordinates reach ±420). */
const EXTENT = 500;

const RADIUS: Record<TalentNode["type"], number> = {
  start: 38,
  small: 21,
  notable: 29,
  keystone: 30,
};

type Branch = "str" | "mneme" | "dex" | "def" | "start";

function branchOf(id: string): Branch {
  if (id.startsWith("str") || id === "keystone_berserk") return "str";
  if (id.startsWith("mneme") || id === "keystone_mindstorm") return "mneme";
  if (id.startsWith("dex") || id === "keystone_shadow") return "dex";
  if (id.startsWith("def") || id === "keystone_titan") return "def";
  return "start";
}

const STAT_KEY: Record<string, I18nKey> = {
  damagePercent: "skilltree.stat.damage",
  maxHpPercent: "skilltree.stat.maxHp",
  defensePercent: "skilltree.stat.defense",
  critChancePercent: "skilltree.stat.critChance",
  critMultiplierPercent: "skilltree.stat.critDamage",
  attackSpeedPercent: "skilltree.stat.extraAttack",
  hpRegenPercent: "skilltree.stat.regen",
  cooldownReductionPercent: "skilltree.stat.cooldown",
  xpGainPercent: "skilltree.stat.xp",
  mnemeGainPercent: "skilltree.stat.mneme",
};

function statLines(
  node: TalentNode,
  t: (key: I18nKey) => string,
): { readonly text: string; readonly negative: boolean }[] {
  return Object.entries(node.stats).map(([key, value]) => {
    const label = STAT_KEY[key] !== undefined ? t(STAT_KEY[key]) : key;
    const sign = value > 0 ? "+" : "−";
    return {
      text: `${sign}${String(Math.abs(value))} % ${label}`,
      negative: value < 0,
    };
  });
}

/** Short value shown inside small nodes, e.g. "+4". */
function nodeBadge(node: TalentNode): string {
  const first = Object.values(node.stats)[0] ?? 0;
  return `${first > 0 ? "+" : "−"}${String(Math.abs(first))}`;
}

export function SkillTreePanel({ session }: Props) {
  const state = useStore(session.store);
  const t = session.i18n.translate.bind(session.i18n);
  const allocated = new Set(state.talents.allocatedNodeIds);
  const [selectedId, setSelectedId] = useState<string>("start_0");
  const selected = NODE_MAP[selectedId] ?? NODES[0];

  const edges: { readonly a: TalentNode; readonly b: TalentNode }[] = [];
  const seen = new Set<string>();
  for (const node of NODES) {
    for (const otherId of node.connections) {
      const other = NODE_MAP[otherId];
      const key = [node.id, otherId].sort().join("|");
      if (other && !seen.has(key)) {
        seen.add(key);
        edges.push({ a: node, b: other });
      }
    }
  }

  const stateOf = (id: string): "is-allocated" | "is-available" | "is-locked" =>
    allocated.has(id)
      ? "is-allocated"
      : session.talents.isNodeAllocatable(id)
        ? "is-available"
        : "is-locked";

  const selectedState = selected ? stateOf(selected.id) : "is-locked";
  const canUnallocate = selected
    ? session.talents.canUnallocateNode(selected.id)
    : false;

  return (
    <section class="hub-panel talent-tree" data-testid="skilltree-panel">
      <PanelHead
        title={t("hub.skilltree")}
        aside={
          <Tip text={t("skilltree.pointsTip")}>
            <span data-testid="talent-points">
              {t("skilltree.summary")
                .replace("{points}", String(state.talents.points))
                .replace("{nodes}", String(Math.max(0, allocated.size - 1)))}
            </span>
          </Tip>
        }
      />

      <div class="talent-tree__body">
        <div class="talent-tree__canvas">
          <svg
            class="talent-tree__svg"
            viewBox={`${String(-EXTENT)} ${String(-EXTENT)} ${String(EXTENT * 2)} ${String(EXTENT * 2)}`}
            role="group"
            aria-label={t("hub.skilltree")}
          >
            <g class="talent-tree__edges">
              {edges.map(({ a, b }) => {
                const lit = allocated.has(a.id) && allocated.has(b.id);
                const reach =
                  !lit && (allocated.has(a.id) || allocated.has(b.id));
                return (
                  <line
                    key={`${a.id}-${b.id}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    class={
                      lit
                        ? `talent-edge is-lit branch-${branchOf(b.id === "start_0" ? a.id : b.id)}`
                        : reach
                          ? "talent-edge is-reach"
                          : "talent-edge"
                    }
                  />
                );
              })}
            </g>
            {NODES.map((node) => {
              const r = RADIUS[node.type];
              const nodeState = stateOf(node.id);
              const isSelected = node.id === selected?.id;
              const branch = branchOf(node.id);
              const label =
                node.type === "notable" || node.type === "keystone";
              return (
                <g
                  key={node.id}
                  class={`talent-node talent-node--${node.type} branch-${branch} ${nodeState}${isSelected ? " is-selected" : ""}`}
                  transform={`translate(${String(node.x)} ${String(node.y)})`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isSelected}
                  aria-label={`${node.name}: ${statLines(node, t)
                    .map((line) => line.text)
                    .join(", ")}`}
                  data-testid={`talent-node-${node.id}`}
                  onClick={() => {
                    setSelectedId(node.id);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setSelectedId(node.id);
                    }
                  }}
                >
                  {isSelected ? (
                    <circle class="talent-node__focus" r={r + 9} />
                  ) : null}
                  {node.type === "keystone" ? (
                    <rect
                      class="talent-node__shape"
                      x={-r}
                      y={-r}
                      width={r * 2}
                      height={r * 2}
                      transform="rotate(45)"
                    />
                  ) : (
                    <circle class="talent-node__shape" r={r} />
                  )}
                  {node.type === "notable" || node.type === "start" ? (
                    <circle class="talent-node__ring" r={r - 5} />
                  ) : null}
                  <text class="talent-node__badge" dy="0.35em">
                    {node.type === "start" ? "◈" : nodeBadge(node)}
                  </text>
                  {label ? (
                    <text
                      class="talent-node__label"
                      y={node.y < 0 ? -(r + 16) : r + 30}
                    >
                      {node.name}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </svg>
          <ul class="talent-tree__legend" aria-hidden="true">
            <li class="branch-str">{t("skilltree.branch.str")}</li>
            <li class="branch-mneme">{t("skilltree.branch.mneme")}</li>
            <li class="branch-dex">{t("skilltree.branch.dex")}</li>
            <li class="branch-def">{t("skilltree.branch.def")}</li>
          </ul>
        </div>

        {selected ? (
          <aside
            class={`talent-tree__detail branch-${branchOf(selected.id)}`}
            data-testid="talent-detail"
            aria-live="polite"
          >
            <p class="talent-tree__kind">
              {t(`skilltree.type.${selected.type}` as I18nKey)}
            </p>
            <h3 class="talent-tree__name">{selected.name}</h3>
            <ul class="talent-tree__stats">
              {statLines(selected, t).map((line) => (
                <li key={line.text} class={line.negative ? "is-negative" : ""}>
                  {line.text}
                </li>
              ))}
            </ul>
            <p class="talent-tree__desc">{selected.description}</p>
            <p class="talent-tree__cost">
              {selected.type === "start"
                ? t("skilltree.startNode")
                : t("skilltree.cost").replace("{cost}", String(selected.cost))}
            </p>
            {selected.type === "start" ? null : selectedState === "is-allocated" ? (
              <button
                type="button"
                class="game__btn"
                data-testid={`talent-unallocate-${selected.id}`}
                disabled={!canUnallocate}
                title={canUnallocate ? undefined : t("skilltree.refundBlocked")}
                onClick={() => {
                  session.talents.unallocateNode(selected.id);
                }}
              >
                {t("skilltree.refund")}
              </button>
            ) : (
              <button
                type="button"
                class="game__btn game__btn--primary game__btn--framed"
                data-testid={`talent-allocate-${selected.id}`}
                disabled={selectedState !== "is-available"}
                onClick={() => {
                  session.talents.allocateNode(selected.id);
                }}
              >
                {t("skilltree.allocate")}
              </button>
            )}
            {selectedState === "is-locked" && selected.type !== "start" ? (
              <p class="talent-tree__hint">
                {state.talents.points < selected.cost &&
                selected.connections.some((id) => allocated.has(id))
                  ? t("skilltree.needPoints")
                  : t("skilltree.needPath")}
              </p>
            ) : null}
            <Tip text={t("skilltree.resetTip")}>
              <button
                type="button"
                class="game__btn game__btn--ghost talent-tree__reset"
                onClick={() => {
                  session.talents.resetTalents();
                }}
              >
                {t("skilltree.reset")}
              </button>
            </Tip>
          </aside>
        ) : null}
      </div>
    </section>
  );
}
