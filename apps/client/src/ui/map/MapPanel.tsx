import {
  getMapRegionForChapter,
  MAP_REGIONS,
  type MapRegion,
  type MapRegionIcon,
} from "@adv/content";
import { formatAmount } from "@adv/core";
import { useState } from "preact/hooks";

import type { GameSession } from "../../services/game-session";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
  /** Switch the hub to the chronicle (chapter already selected). */
  readonly onTravel?: () => void;
};

type RegionStatus = "current" | "cleared" | "open" | "fog";

/** Board coordinate space of the drawn map (matches CSS aspect-ratio). */
const BOARD_W = 1000;
const BOARD_H = 620;

const STATUS_KEY = {
  current: "map.statusCurrent",
  cleared: "map.statusCleared",
  open: "map.statusOpen",
  fog: "map.statusFog",
} as const;

function boardPoint(region: MapRegion): readonly [number, number] {
  return [(region.xPct / 100) * BOARD_W, (region.yPct / 100) * BOARD_H];
}

/** Gentle S-curve between two nodes (control points pulled horizontally). */
function segmentPath(from: MapRegion, to: MapRegion): string {
  const [x1, y1] = boardPoint(from);
  const [x2, y2] = boardPoint(to);
  const dx = (x2 - x1) * 0.55;
  return `M ${String(x1)} ${String(y1)} C ${String(x1 + dx)} ${String(y1)}, ${String(x2 - dx)} ${String(y2)}, ${String(x2)} ${String(y2)}`;
}

export function RegionGlyph({ icon }: { readonly icon: MapRegionIcon }) {
  return (
    <svg
      class="map-glyph"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      aria-hidden="true"
      focusable="false"
    >
      {icon === "camp" ? (
        <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
          <path d="M5 25 L16 7 L27 25 Z" />
          <path d="M16 7 L16 25 M12.5 25 L16 18 L19.5 25" />
          <path d="M3 25 H29" stroke-linecap="round" />
        </g>
      ) : null}
      {icon === "cliffs" ? (
        <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
          <path d="M3 26 L10 11 L14 17 L19 6 L29 26 Z" />
          <path d="M19 6 L17 14 L21 17 L18 26 M10 11 L11 18" stroke-width="1" />
        </g>
      ) : null}
      {icon === "vault" ? (
        <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
          <path d="M6 27 V13 A10 10 0 0 1 26 13 V27" />
          <path d="M11 27 V15 A5 5 0 0 1 21 15 V27" />
          <circle cx="16" cy="20" r="1.6" fill="currentColor" />
          <path d="M3 27 H29" stroke-linecap="round" />
        </g>
      ) : null}
      {icon === "shrine" ? (
        <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
          <path d="M4 12 L16 5 L28 12 Z" />
          <path d="M7 12 V25 M12.5 12 V25 M19.5 12 V25 M25 12 V25" />
          <path d="M4 25 H28 M3 28 H29" stroke-linecap="round" />
        </g>
      ) : null}
      {icon === "mist" ? (
        <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round">
          <path d="M5 11 C9 8, 13 14, 17 11 S 25 8, 27 11" />
          <path d="M3 17 C7 14, 11 20, 16 17 S 24 14, 29 17" />
          <path d="M5 23 C9 20, 13 26, 17 23 S 25 20, 27 23" />
        </g>
      ) : null}
    </svg>
  );
}

function LockGlyph() {
  return (
    <svg
      class="map-glyph"
      viewBox="0 0 32 32"
      width="32"
      height="32"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
        <rect x="8" y="14" width="16" height="12" rx="1.5" />
        <path d="M11 14 V10 A5 5 0 0 1 21 10 V14" />
        <path d="M16 18.5 V21.5" stroke-linecap="round" />
      </g>
    </svg>
  );
}

/** Hand-drawn wasteland: ridges, cracks, the Lethe and a compass rose. */
function MapTerrain() {
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id="map-ground" cx="45%" cy="55%" r="75%">
          <stop offset="0%" stop-color="#1a1610" />
          <stop offset="55%" stop-color="#0e0c09" />
          <stop offset="100%" stop-color="#050507" />
        </radialGradient>
        <radialGradient id="map-fog" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#6e6e7a" stop-opacity="0.32" />
          <stop offset="60%" stop-color="#3a3a42" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#050507" stop-opacity="0" />
        </radialGradient>
        <pattern
          id="map-grid"
          width="50"
          height="50"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M 50 0 L 0 0 0 50"
            fill="none"
            stroke="rgba(197,160,89,0.05)"
            stroke-width="1"
          />
        </pattern>
        <pattern
          id="map-ash"
          width="140"
          height="110"
          patternUnits="userSpaceOnUse"
        >
          <g fill="rgba(197,160,89,0.10)">
            <circle cx="12" cy="18" r="1.1" />
            <circle cx="64" cy="9" r="0.8" />
            <circle cx="101" cy="40" r="1.3" />
            <circle cx="33" cy="71" r="0.9" />
            <circle cx="88" cy="92" r="1" />
            <circle cx="126" cy="74" r="0.7" />
          </g>
        </pattern>
      </defs>
      <rect width={BOARD_W} height={BOARD_H} fill="url(#map-ground)" />
      <rect width={BOARD_W} height={BOARD_H} fill="url(#map-grid)" />
      <rect width={BOARD_W} height={BOARD_H} fill="url(#map-ash)" />

      {/* Contour lines */}
      <g fill="none" stroke="rgba(197,160,89,0.08)" stroke-width="1">
        <path d="M -20 140 C 120 100, 220 180, 360 130 S 620 60, 760 110 S 940 170, 1020 120" />
        <path d="M -20 175 C 130 135, 230 215, 370 165 S 630 95, 770 145 S 950 205, 1020 155" />
        <path d="M -20 520 C 140 480, 260 560, 420 515 S 700 470, 820 530 S 960 560, 1020 540" />
        <path d="M -20 560 C 150 520, 270 600, 430 555 S 710 510, 830 570 S 970 600, 1020 580" />
      </g>

      {/* Ridges */}
      <g
        fill="none"
        stroke="rgba(197,160,89,0.16)"
        stroke-width="1.2"
        stroke-linejoin="round"
      >
        <path d="M 210 150 L 240 112 L 262 134 L 290 92 L 322 140 L 350 118 L 380 158" />
        <path d="M 560 120 L 590 84 L 610 104 L 640 70 L 668 108" />
        <path d="M 760 470 L 788 436 L 812 458 L 840 420 L 872 466" />
      </g>

      {/* Ruins */}
      <g fill="none" stroke="rgba(197,160,89,0.18)" stroke-width="1.1">
        <path d="M 120 250 V 226 H 130 V 250 M 138 250 V 214 H 150 V 250 M 112 250 H 158" />
        <path d="M 560 520 V 496 L 568 488 L 576 496 V 520 M 552 520 H 590" />
        <path d="M 820 150 V 120 H 832 V 150 M 840 150 V 132 H 850 V 150 M 812 150 H 858" />
        <path d="M 400 560 L 410 540 L 422 560 Z M 430 560 L 438 546 L 446 560 Z" />
      </g>

      {/* Cracks in the ash */}
      <g fill="none" stroke="rgba(0,0,0,0.65)" stroke-width="2">
        <path d="M 80 300 L 130 320 L 150 360 L 210 380" />
        <path d="M 600 420 L 640 400 L 700 410 L 720 450" />
        <path d="M 420 250 L 450 230 L 500 240" />
      </g>

      {/* The Lethe */}
      <path
        d="M 1020 20 C 900 80, 880 200, 760 230 S 560 260, 520 360 S 420 520, 300 600 L 260 640"
        fill="none"
        stroke="rgba(74,139,153,0.28)"
        stroke-width="7"
        stroke-linecap="round"
      />
      <path
        d="M 1020 20 C 900 80, 880 200, 760 230 S 560 260, 520 360 S 420 520, 300 600 L 260 640"
        fill="none"
        stroke="rgba(111,181,199,0.25)"
        stroke-width="1.2"
        stroke-dasharray="2 10"
      />

      {/* Compass rose */}
      <g
        transform="translate(915 545)"
        fill="none"
        stroke="rgba(197,160,89,0.45)"
        stroke-width="1"
      >
        <circle r="34" />
        <circle r="26" stroke-opacity="0.5" />
        <path d="M 0 -42 L 5 -5 L 0 0 L -5 -5 Z" fill="rgba(197,160,89,0.55)" />
        <path d="M 0 42 L 5 5 L 0 0 L -5 5 Z" />
        <path d="M -42 0 L -5 -5 L 0 0 L -5 5 Z" />
        <path d="M 42 0 L 5 -5 L 0 0 L 5 5 Z" />
        <text
          y="-48"
          text-anchor="middle"
          fill="rgba(197,160,89,0.6)"
          stroke="none"
          font-size="12"
          font-family="Cinzel, serif"
        >
          N
        </text>
      </g>

      {/* Vignette */}
      <rect
        width={BOARD_W}
        height={BOARD_H}
        fill="none"
        stroke="rgba(0,0,0,0.6)"
        stroke-width="40"
      />
    </g>
  );
}

export function MapPanel({ session, onTravel }: Props) {
  const state = useStore(session.store);
  const locale = state.settings.locale;
  const t = session.i18n.translate.bind(session.i18n);

  const bossProgress = state.hero.prestige.bossProgress;
  const currentBoss = session.story.getCurrentBoss();
  const totalBosses = session.story.getBosses().length;
  /** Chapter of the next fight; past the last chapter when all are won. */
  const currentChapter =
    currentBoss?.chapter ??
    (MAP_REGIONS[MAP_REGIONS.length - 1]?.chapters[1] ?? 10) + 1;
  const currentRegion = getMapRegionForChapter(
    Math.min(currentChapter, MAP_REGIONS[MAP_REGIONS.length - 1]?.chapters[1] ?? 10),
  );

  const fightsInChapter = (chapter: number): number =>
    session.story.getBossesForChapter(chapter).length;
  const firstBossIndex = (chapter: number): number => {
    let index = 0;
    for (let c = 1; c < chapter; c += 1) {
      index += fightsInChapter(c);
    }
    return index;
  };
  const doneInChapter = (chapter: number): number =>
    Math.max(
      0,
      Math.min(fightsInChapter(chapter), bossProgress - firstBossIndex(chapter)),
    );

  const statusOf = (region: MapRegion): RegionStatus => {
    const [from, to] = region.chapters;
    if (currentChapter < from) {
      return "fog";
    }
    if (currentChapter > to) {
      return "cleared";
    }
    return currentBoss === null ? "cleared" : "current";
  };

  const [selectedId, setSelectedId] = useState<string>(currentRegion.id);
  const selected: MapRegion =
    MAP_REGIONS.find((region) => region.id === selectedId) ?? currentRegion;
  const selectedStatus = statusOf(selected);

  const nameOf = (region: MapRegion): string =>
    statusOf(region) === "fog"
      ? "???"
      : locale === "en"
        ? region.nameEn
        : region.nameDe;
  const blurbOf = (region: MapRegion): string =>
    locale === "en" ? region.blurbEn : region.blurbDe;

  const discovered = MAP_REGIONS.filter(
    (region) => statusOf(region) !== "fog",
  ).length;

  const selectedChapters: number[] = [];
  for (let c = selected.chapters[0]; c <= selected.chapters[1]; c += 1) {
    selectedChapters.push(c);
  }
  const nextFoe =
    selectedStatus === "current" && currentBoss !== null ? currentBoss : null;

  const travel = (): void => {
    const target =
      selectedStatus === "current" ? currentChapter : selected.chapters[0];
    session.story.selectChapter(target);
    onTravel?.();
  };

  return (
    <section class="map-panel" data-testid="map-panel">
      <div class="map-panel__board" data-testid="map-board">
        <div class="map-panel__frame">
          <svg
            class="map-panel__svg"
            viewBox={`0 0 ${String(BOARD_W)} ${String(BOARD_H)}`}
            preserveAspectRatio="none"
            aria-hidden="true"
            focusable="false"
          >
            <MapTerrain />
            {MAP_REGIONS.slice(1).map((region, index) => {
              const from = MAP_REGIONS[index];
              if (from === undefined) {
                return null;
              }
              const walked = statusOf(region) !== "fog";
              return (
                <path
                  key={`route-${region.id}`}
                  class={walked ? "map-route is-walked" : "map-route"}
                  d={segmentPath(from, region)}
                />
              );
            })}
            {MAP_REGIONS.filter((region) => statusOf(region) === "fog").map(
              (region) => {
                const [x, y] = boardPoint(region);
                return (
                  <ellipse
                    key={`fog-${region.id}`}
                    class="map-fog"
                    cx={x}
                    cy={y}
                    rx="130"
                    ry="90"
                    fill="url(#map-fog)"
                  />
                );
              },
            )}
          </svg>

          {MAP_REGIONS.map((region) => {
            const status = statusOf(region);
            const active = region.id === selected.id;
            return (
              <button
                key={region.id}
                type="button"
                class={`map-node map-node--${status}${active ? " is-active" : ""}`}
                style={{
                  left: `${String(region.xPct)}%`,
                  top: `${String(region.yPct)}%`,
                }}
                data-testid={`map-hotspot-${region.id}`}
                aria-pressed={active}
                aria-label={`${nameOf(region)} · ${t(STATUS_KEY[status])}`}
                onClick={() => {
                  setSelectedId(region.id);
                }}
              >
                <span class="map-node__seal">
                  {status === "fog" ? <LockGlyph /> : <RegionGlyph icon={region.icon} />}
                </span>
                <span class="map-node__label">{nameOf(region)}</span>
                <span class="map-node__sub">
                  {t("map.chapterRange")
                    .replace("{from}", String(region.chapters[0]))
                    .replace("{to}", String(region.chapters[1]))}
                </span>
                {region.id === currentRegion.id && currentBoss !== null ? (
                  <span class="map-node__hero" title={t("map.heroMarker")} />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      <aside class="map-panel__detail shell-frame" data-testid="map-detail">
        <span class="shell-frame__corners" aria-hidden="true" />
        <header class="map-detail__head">
          <h2 class="game__heading">{t("hub.mapTitle")}</h2>
          <p class="map-detail__count">
            {t("map.regionsFound")
              .replace("{found}", String(discovered))
              .replace("{total}", String(MAP_REGIONS.length))}
          </p>
        </header>

        <div class="map-detail__region">
          <span class="map-detail__seal" aria-hidden="true">
            {selectedStatus === "fog" ? (
              <LockGlyph />
            ) : (
              <RegionGlyph icon={selected.icon} />
            )}
          </span>
          <div class="map-detail__title">
            <p class="map-panel__name" data-testid="map-region-name">
              {nameOf(selected)}
            </p>
            <p class="map-detail__meta">
              <span class={`map-pill map-pill--${selectedStatus}`}>
                {t(STATUS_KEY[selectedStatus])}
              </span>
              <span>
                {t("map.chapterRange")
                  .replace("{from}", String(selected.chapters[0]))
                  .replace("{to}", String(selected.chapters[1]))}
              </span>
            </p>
          </div>
        </div>

        <p class="map-panel__blurb">
          {selectedStatus === "fog"
            ? t("map.unlockHint").replace(
                "{chapter}",
                String(selected.chapters[0] - 1),
              )
            : blurbOf(selected)}
        </p>

        {selectedStatus !== "fog" ? (
          <ul class="map-detail__chapters">
            {selectedChapters.map((chapter) => {
              const done = doneInChapter(chapter);
              const total = fightsInChapter(chapter);
              const pct = total > 0 ? Math.round((done / total) * 100) : 0;
              return (
                <li key={chapter} class="map-chapter">
                  <span class="map-chapter__label">
                    {t("map.chapterLabel").replace("{chapter}", String(chapter))}
                  </span>
                  <span class="map-chapter__value">
                    {String(done)}/{String(total)}
                  </span>
                  <span
                    class="map-chapter__bar"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={total}
                    aria-valuenow={done}
                    aria-label={t("map.chapterLabel").replace(
                      "{chapter}",
                      String(chapter),
                    )}
                  >
                    <span style={{ width: `${String(pct)}%` }} />
                  </span>
                </li>
              );
            })}
          </ul>
        ) : null}

        {nextFoe !== null ? (
          <div class="map-detail__foe" data-testid="map-next-foe">
            <p class="map-detail__foe-label">{t("map.nextFoe")}</p>
            <p class="map-detail__foe-name">
              #{String(nextFoe.id)} {nextFoe.name}
            </p>
            <p class="map-detail__foe-stats">
              {t("map.foeStats")
                .replace("{hp}", formatAmount(nextFoe.hp))
                .replace("{atk}", formatAmount(nextFoe.attack))
                .replace("{def}", formatAmount(nextFoe.defense))}
            </p>
          </div>
        ) : null}
        {selectedStatus === "cleared" ? (
          <p class="game__meta">{t("map.clearedHint")}</p>
        ) : null}

        {selectedStatus !== "fog" ? (
          <button
            type="button"
            class="game__btn game__btn--primary game__btn--framed map-detail__travel"
            data-testid="map-travel"
            title={t("map.travelTip")}
            onClick={travel}
          >
            {selectedStatus === "current" ? t("map.travel") : t("map.revisit")}
          </button>
        ) : null}

        <div class="map-detail__journey">
          <p class="map-detail__journey-head">
            <span>{t("map.journey")}</span>
            <span>
              {t("map.journeyProgress")
                .replace("{done}", String(Math.min(bossProgress, totalBosses)))
                .replace("{total}", String(totalBosses))}
            </span>
          </p>
          <ol class="map-detail__route">
            {MAP_REGIONS.map((region) => {
              const status = statusOf(region);
              return (
                <li key={region.id}>
                  <button
                    type="button"
                    class={`map-route-row map-route-row--${status}${region.id === selected.id ? " is-active" : ""}`}
                    onClick={() => {
                      setSelectedId(region.id);
                    }}
                  >
                    <span class="map-route-row__dot" aria-hidden="true" />
                    <span class="map-route-row__name">{nameOf(region)}</span>
                    <span class="map-route-row__status">
                      {t(STATUS_KEY[status])}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </aside>
    </section>
  );
}
