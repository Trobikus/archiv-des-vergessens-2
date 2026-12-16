import { TALENT_NODES } from "@adv/content";

import type { GameSession } from "../../services/game-session";
import { Tip } from "../Tip";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

export function SkillTreePanel({ session }: Props) {
  const state = useStore(session.store);
  const allocated = new Set(state.talents.allocatedNodeIds);
  const nodes = Object.values(TALENT_NODES);

  return (
    <section class="hub-panel" data-testid="skilltree-panel">
      <h2 class="game__heading">{session.i18n.translate("hub.skilltree")}</h2>
      <p class="game__meta">
        <Tip text={session.i18n.translate("skilltree.pointsTip")}>
          {session.i18n
            .translate("skilltree.summary")
            .replace("{points}", String(state.talents.points))
            .replace("{nodes}", String(Math.max(0, allocated.size - 1)))}
        </Tip>
      </p>

      <div class="hub-skill-grid">
        {nodes.map((node) => {
          const isAllocated = allocated.has(node.id);
          const canAllocate = session.talents.isNodeAllocatable(node.id);
          const canUnallocate = session.talents.canUnallocateNode(node.id);
          return (
            <article
              key={node.id}
              class={
                isAllocated
                  ? "hub-skill-node tip tip--below is-allocated"
                  : canAllocate
                    ? "hub-skill-node tip tip--below is-available"
                    : "hub-skill-node tip tip--below"
              }
            >
              <p class="hub-skill-node__icon">{node.icon}</p>
              <p class="hub-skill-node__name">{node.name}</p>
              <p class="game__meta hub-skill-node__desc">{node.description}</p>
              <p class="game__meta">
                {session.i18n
                  .translate("skilltree.cost")
                  .replace("{cost}", String(node.cost))}
              </p>
              <span class="tip__bubble" role="tooltip">
                <strong class="tip__title">{node.name}</strong>
                <span>{node.description}</span>
              </span>
              {isAllocated ? (
                <button
                  type="button"
                  class="game__btn"
                  data-testid={`talent-unallocate-${node.id}`}
                  disabled={!canUnallocate}
                  onClick={() => {
                    session.talents.unallocateNode(node.id);
                  }}
                >
                  {session.i18n.translate("skilltree.refund")}
                </button>
              ) : (
                <button
                  type="button"
                  class="game__btn game__btn--primary"
                  data-testid={`talent-allocate-${node.id}`}
                  disabled={!canAllocate}
                  onClick={() => {
                    session.talents.allocateNode(node.id);
                  }}
                >
                  {session.i18n.translate("skilltree.allocate")}
                </button>
              )}
            </article>
          );
        })}
      </div>

      <Tip text={session.i18n.translate("skilltree.resetTip")}>
        <button
          type="button"
          class="game__btn game__btn--ghost"
          onClick={() => {
            session.talents.resetTalents();
          }}
        >
          {session.i18n.translate("skilltree.reset")}
        </button>
      </Tip>
    </section>
  );
}
