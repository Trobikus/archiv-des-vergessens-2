export type HighlightRect = {
  readonly top: number;
  readonly left: number;
  readonly width: number;
  readonly height: number;
};

type ViewportRect = Pick<DOMRect, "top" | "left" | "width" | "height">;

/**
 * The tutorial overlay lives inside the scaled `PcFrame` (CSS transform), so
 * `position: fixed` resolves against the frame, not the viewport. Convert the
 * target's viewport rect into the overlay's unscaled local coordinates.
 */
export function toOverlayRect(
  target: ViewportRect,
  overlay: ViewportRect,
  overlayLayoutWidth: number,
  overlayLayoutHeight: number,
): HighlightRect {
  const scaleX =
    overlayLayoutWidth > 0 && overlay.width > 0
      ? overlay.width / overlayLayoutWidth
      : 1;
  const scaleY =
    overlayLayoutHeight > 0 && overlay.height > 0
      ? overlay.height / overlayLayoutHeight
      : 1;
  return {
    top: (target.top - overlay.top) / scaleY,
    left: (target.left - overlay.left) / scaleX,
    width: target.width / scaleX,
    height: target.height / scaleY,
  };
}
