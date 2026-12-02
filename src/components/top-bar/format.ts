/**
 * Play time left, written so it can't be mistaken for a clock time: "15 min", or "40 sec" in the last minute.
 * Minutes round up, so the pill never shows "0 min" while there is still time.
 */
export function formatLeft(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  if (s < 60) return `${s} sec`;
  return `${Math.ceil(s / 60)} min`;
}

function plural(count: number, unit: string) {
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

export function spokenLeft(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  const parts = [m ? plural(m, "minute") : "", r ? plural(r, "second") : ""].filter(Boolean);
  return parts.length ? `${parts.join(" ")} of play time left today` : "No play time left today";
}
