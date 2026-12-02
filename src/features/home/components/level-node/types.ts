import type { LevelDef, LevelStatus } from "@/data/levels";

export interface LevelNodeProps {
  level: LevelDef;
  status: LevelStatus;
  /** Best stars won, for a finished level. */
  stars?: number;
  size: number;
  x: number;
  y: number;
  side: "left" | "right";
  pop?: number;
  onPlay: (level: LevelDef) => void;
}
