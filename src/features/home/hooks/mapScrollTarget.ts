/** What the map needs to know before it can scroll the child's level into view. */
export type MapScrollState = {
  focusY: number | null;
  mapTop: number | null;
  regionHeight: number;
  contentHeight: number;
  allDone: boolean;
};

/**
 * Where to scroll so the focused level sits in the middle of the visible map, and whether the content is tall enough
 * yet for that scroll to land. Android clamps a scroll to the content it has laid out so far, so a scroll sent before
 * the map grows to full height stops short, part way up the trail.
 */
export function mapScrollTarget(state: MapScrollState): { y: number; reachable: boolean } | null {
  const { focusY, mapTop, regionHeight, contentHeight, allDone } = state;
  if (focusY === null || mapTop === null || regionHeight <= 0) {
    return null;
  }
  const levelBottom = mapTop + focusY + 22;
  const y = allDone ? 0 : Math.max(0, Math.round(levelBottom - regionHeight / 2));
  const maxScroll = Math.max(0, contentHeight - regionHeight);
  return { y: Math.min(y, maxScroll), reachable: allDone || contentHeight >= levelBottom };
}
