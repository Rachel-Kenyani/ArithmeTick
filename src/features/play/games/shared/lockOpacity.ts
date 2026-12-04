const LOCKED_OPACITY = 0.4;

/** How faded the tappable pieces are: dimmed while Brijo reads the instruction, full once the board is free. */
export function lockOpacity(locked: boolean): number {
  return locked ? LOCKED_OPACITY : 1;
}
