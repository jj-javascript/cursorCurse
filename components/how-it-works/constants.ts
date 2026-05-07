/** Total loop duration in ms (plan: ~20–25s) */
export const LOOP_MS = 25000;

export type AnimationPhase =
  | "join"
  | "canvas"
  | "brainstorm"
  | "build"
  | "reveal"
  | "reset";

export const PHASE_MS = {
  join: 5000,
  canvas: 2000,
  brainstorm: 7000,
  build: 6000,
  reveal: 3000,
  reset: 2000,
} as const;

export function phaseAtTime(t: number): AnimationPhase {
  const { join, canvas, brainstorm, build, reveal, reset } = PHASE_MS;
  const c1 = join;
  const c2 = c1 + canvas;
  const c3 = c2 + brainstorm;
  const c4 = c3 + build;
  const c5 = c4 + reveal;
  if (t < c1) return "join" as const;
  if (t < c2) return "canvas" as const;
  if (t < c3) return "brainstorm" as const;
  if (t < c4) return "build" as const;
  if (t < c5) return "reveal" as const;
  return "reset" as const;
}

export function timeInPhase(t: number): number {
  const { join, canvas, brainstorm, build, reveal, reset } = PHASE_MS;
  const c1 = join;
  const c2 = c1 + canvas;
  const c3 = c2 + brainstorm;
  const c4 = c3 + build;
  const c5 = c4 + reveal;
  if (t < c1) return t / join;
  if (t < c2) return (t - c1) / canvas;
  if (t < c3) return (t - c2) / brainstorm;
  if (t < c4) return (t - c3) / build;
  if (t < c5) return (t - c4) / reveal;
  return (t - c5) / reset;
}

/** 0–1 while tiles are joining; stays 1 after join phase. */
export function joinProgressAt(t: number): number {
  if (t < PHASE_MS.join) return t / PHASE_MS.join;
  return 1;
}

export const VIDEO_TILE_BACKGROUNDS = [
  "linear-gradient(135deg, #E8F5E9 0%, #C8E6C9 100%)",
  "linear-gradient(135deg, #E3F2FD 0%, #BBDEFB 100%)",
  "linear-gradient(135deg, #FFF3E0 0%, #FFE0B2 100%)",
  "linear-gradient(135deg, #F3E5F5 0%, #E1BEE7 100%)",
];

/** Portrait URLs — diverse stock portraits (randomuser.me) */
export const MEMBER_PORTRAITS = [
  "https://randomuser.me/api/portraits/women/68.jpg",
  "https://randomuser.me/api/portraits/men/32.jpg",
  "https://randomuser.me/api/portraits/women/44.jpg",
  "https://randomuser.me/api/portraits/men/75.jpg",
];

export const MEMBER_NAMES = ["Maya Chen", "Jordan Ali", "Priya Patel", "Sam Okonkwo"];

export type CollaborationTool = "draw" | "shape" | "sticky" | "connector";

export const MEMBER_CURSOR_COLORS = [
  "#0F766E", // teal
  "#1D4ED8", // blue
  "#D97706", // amber
  "#7C3AED", // violet
];

export const MEMBER_TOOLS: CollaborationTool[] = [
  "draw",
  "shape",
  "sticky",
  "connector",
];
