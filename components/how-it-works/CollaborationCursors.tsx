"use client";

import { motion } from "framer-motion";
import {
  MEMBER_CURSOR_COLORS,
  MEMBER_NAMES,
  MEMBER_TOOLS,
  type AnimationPhase,
  type CollaborationTool,
} from "./constants";

type Props = {
  phase: AnimationPhase;
  phaseProgress: number;
  reduceMotion: boolean;
};

const CURSOR_ANCHORS = [
  { left: "21%", top: "26%" },
  { left: "69%", top: "26%" },
  { left: "30%", top: "66%" },
  { left: "72%", top: "63%" },
];

const CURSOR_KEYFRAMES = [
  { x: [0, 28, -8, 0], y: [0, -12, 18, 0], duration: 5.6 },
  { x: [0, -18, 16, 0], y: [0, 14, -8, 0], duration: 6.2 },
  { x: [0, 12, -16, 0], y: [0, -15, 6, 0], duration: 5.9 },
  { x: [0, -24, 14, 0], y: [0, 10, -14, 0], duration: 6.4 },
];

function toolAdornment(tool: CollaborationTool, color: string, animate: boolean) {
  switch (tool) {
    case "draw":
      return (
        <motion.svg
          className="absolute left-5 top-4 h-9 w-16"
          viewBox="0 0 64 36"
          fill="none"
          initial={{ pathLength: 0, opacity: 0.2 }}
          animate={
            animate
              ? { pathLength: [0.1, 1, 0.2], opacity: [0.25, 0.9, 0.25] }
              : { pathLength: 1, opacity: 0.55 }
          }
          transition={{ repeat: Infinity, duration: 1.9, ease: "easeInOut" }}
        >
          <motion.path
            d="M4 20 C 14 6, 24 30, 36 14 C 42 7, 53 18, 60 10"
            stroke={color}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </motion.svg>
      );
    case "shape":
      return (
        <motion.div
          className="absolute left-5 top-3 h-10 w-12 rounded-md border-2 border-dashed bg-white/40"
          style={{ borderColor: color }}
          animate={animate ? { scale: [0.92, 1.04, 0.96], rotate: [0, 2, -1, 0] } : {}}
          transition={{ repeat: Infinity, duration: 2.4, ease: "easeInOut" }}
        >
          <span
            className="absolute -right-2 -top-1 h-4 w-4 rounded-full border-2 bg-white/80"
            style={{ borderColor: color }}
          />
        </motion.div>
      );
    case "sticky":
      return (
        <motion.div
          className="absolute left-5 top-3 h-10 w-10 rounded-[3px] border border-brown-300 bg-amber-100/95 shadow-sm"
          animate={animate ? { rotate: [-5, 4, -3], y: [0, -2, 0] } : {}}
          transition={{ repeat: Infinity, duration: 2.6, ease: "easeInOut" }}
        >
          <span
            className="absolute left-1.5 top-1.5 h-0.5 w-6 rounded-full opacity-85"
            style={{ backgroundColor: color }}
          />
          <span className="absolute left-1.5 top-3.5 h-0.5 w-5 rounded-full bg-brown-300/80" />
          <span className="absolute left-1.5 top-5.5 h-0.5 w-4 rounded-full bg-brown-300/80" />
        </motion.div>
      );
    case "connector":
      return (
        <motion.svg
          className="absolute left-4 top-3 h-12 w-20"
          viewBox="0 0 78 40"
          fill="none"
          animate={animate ? { opacity: [0.35, 1, 0.4] } : { opacity: 0.6 }}
          transition={{ repeat: Infinity, duration: 1.9, ease: "easeInOut" }}
        >
          <line
            x1="9"
            y1="28"
            x2="58"
            y2="12"
            stroke={color}
            strokeWidth="2"
            strokeDasharray="4 4"
            strokeLinecap="round"
          />
          <circle cx="9" cy="28" r="4" fill="#fff" stroke={color} strokeWidth="2" />
          <circle cx="58" cy="12" r="4" fill="#fff" stroke={color} strokeWidth="2" />
        </motion.svg>
      );
  }
}

export function CollaborationCursors({ phase, reduceMotion }: Props) {
  const showCursors =
    phase === "canvas" ||
    phase === "brainstorm" ||
    phase === "build" ||
    phase === "reveal" ||
    reduceMotion;
  const animate = !reduceMotion && (phase === "brainstorm" || phase === "build");

  return (
    <div className="pointer-events-none absolute inset-0 z-20" aria-hidden>
      {MEMBER_NAMES.map((name, index) => {
        const color = MEMBER_CURSOR_COLORS[index % MEMBER_CURSOR_COLORS.length];
        const tool = MEMBER_TOOLS[index % MEMBER_TOOLS.length];
        const anchor = CURSOR_ANCHORS[index] ?? CURSOR_ANCHORS[0];
        const keyframes = CURSOR_KEYFRAMES[index] ?? CURSOR_KEYFRAMES[0];

        return (
          <motion.div
            key={name}
            className="absolute"
            style={{ left: anchor.left, top: anchor.top }}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{
              opacity: showCursors ? 1 : 0,
              scale: showCursors ? 1 : 0.9,
              x: animate ? keyframes.x : 0,
              y: animate ? keyframes.y : 0,
            }}
            transition={{
              opacity: { duration: 0.3 },
              scale: { duration: 0.3 },
              x: { repeat: Infinity, duration: keyframes.duration, ease: "easeInOut" },
              y: {
                repeat: Infinity,
                duration: keyframes.duration + 0.2,
                ease: "easeInOut",
              },
            }}
          >
            {toolAdornment(tool, color, animate)}
            <svg width="18" height="22" viewBox="0 0 18 22" className="relative z-10 drop-shadow-sm">
              <path
                d="M2 2 L2 18 L7.5 14.2 L10.8 20 L13.8 18.4 L10.4 12.9 L16 12.8 Z"
                fill="white"
                stroke={color}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
            </svg>
            <span
              className="ml-2 mt-1 inline-flex rounded-full border bg-white/95 px-2 py-0.5 text-[10px] font-semibold shadow-sm"
              style={{ color, borderColor: color }}
            >
              {name.split(" ")[0]}
            </span>
          </motion.div>
        );
      })}
    </div>
  );
}
