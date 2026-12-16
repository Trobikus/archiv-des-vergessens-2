import type { HeroClassId } from "@adv/content";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

import { HERO_MODELS } from "./hero-models";
import type { HeroStageHandle } from "./hero-stage-scene";

type Props = {
  readonly classId: HeroClassId;
  /** Bump to replay the class gesture (e.g. on slot click). */
  readonly gestureKey: number;
  readonly ariaLabel: string;
  /** Shown while three.js loads and if WebGL is unavailable. */
  readonly fallback: ComponentChildren;
};

type Status = "loading" | "ready" | "failed";

function prefersReducedMotion(): boolean {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/**
 * Animated 3D hero on a gold-rimmed pedestal. three.js is pulled in with a
 * dynamic import, so it only loads on the character screen.
 */
export function HeroStage({ classId, gestureKey, ariaLabel, fallback }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HeroStageHandle | null>(null);
  const shownRef = useRef<HeroClassId | null>(null);
  const classRef = useRef<HeroClassId>(classId);
  classRef.current = classId;
  const gestureRef = useRef(gestureKey);
  gestureRef.current = gestureKey;
  const [status, setStatus] = useState<Status>("loading");

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (canvas === null) {
      return;
    }
    import("./hero-stage-scene")
      .then(({ createHeroStage }) => {
        if (cancelled) {
          return;
        }
        const stage = createHeroStage(canvas, {
          baseUrl: import.meta.env.BASE_URL,
          reducedMotion: prefersReducedMotion(),
        });
        stageRef.current = stage;
        const first = classRef.current;
        shownRef.current = first;
        return stage
          .show(HERO_MODELS[first], gestureRef.current > 0)
          .then(() => {
            if (cancelled) {
              return;
            }
            setStatus("ready");
            // The class may have changed while the first model loaded.
            const latest = classRef.current;
            if (latest !== shownRef.current) {
              shownRef.current = latest;
              void stage.show(HERO_MODELS[latest], true);
            }
          });
      })
      .catch((error: unknown) => {
        console.warn("[hero-stage] 3D preview unavailable", error);
        if (!cancelled) {
          setStatus("failed");
        }
      });
    return () => {
      cancelled = true;
      stageRef.current?.dispose();
      stageRef.current = null;
      shownRef.current = null;
    };
    // Mount once; class changes are handled by the effect below.
  }, []);

  useEffect(() => {
    const stage = stageRef.current;
    if (stage === null || shownRef.current === classId) {
      return;
    }
    shownRef.current = classId;
    void stage.show(HERO_MODELS[classId], true).catch((error: unknown) => {
      console.warn("[hero-stage] model failed to load", error);
    });
  }, [classId]);

  useEffect(() => {
    if (gestureKey > 0) {
      stageRef.current?.playGesture();
    }
  }, [gestureKey]);

  return (
    <div
      class={`hero-stage is-${status}`}
      data-testid="hero-stage"
      data-status={status}
      data-class={classId}
    >
      {status !== "ready" ? (
        <div class="hero-stage__fallback">{fallback}</div>
      ) : null}
      {status !== "failed" ? (
        <canvas
          ref={canvasRef}
          class="hero-stage__canvas"
          role="img"
          aria-label={ariaLabel}
        />
      ) : null}
    </div>
  );
}
