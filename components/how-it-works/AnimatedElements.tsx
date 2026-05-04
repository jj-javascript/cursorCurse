"use client";

import { motion } from "framer-motion";
import type { AnimationPhase as Phase } from "./constants";

const STICKIES = [
  { text: "JTBD interview", x: "8%", y: "12%", color: "#FFF59D", rot: -3 },
  { text: "Pricing tier", x: "72%", y: "18%", color: "#A5D6A7", rot: 4 },
  { text: "API hooks", x: "14%", y: "58%", color: "#90CAF9", rot: 2 },
  { text: "Q3 launch", x: "68%", y: "62%", color: "#F48FB1", rot: -2 },
];

type StickyProps = {
  phase: Phase;
  phaseProgress: number;
  reduceMotion: boolean;
};

export function AnimatedStickyNotes({
  phase,
  phaseProgress,
  reduceMotion,
}: StickyProps) {
  const pastBrainstorm =
    phase === "brainstorm" || phase === "build" || phase === "reveal";
  const progress =
    phase === "brainstorm"
      ? phaseProgress
      : pastBrainstorm
        ? 1
        : 0;

  return (
    <>
      {STICKIES.map((s, i) => {
        const stagger = i * 0.14;
        const t = Math.max(0, Math.min(1, (progress - stagger) / 0.5));
        const show = reduceMotion ? pastBrainstorm : pastBrainstorm && t > 0;

        return (
          <motion.div
            key={s.text}
            className="absolute z-10 max-w-[28%] rounded-sm px-2 py-1.5 text-[10px] font-medium leading-tight text-brown-900 shadow-md sm:text-xs"
            style={{
              left: s.x,
              top: s.y,
              backgroundColor: s.color,
              rotate: s.rot,
              boxShadow: "2px 3px 0 rgba(44, 24, 16, 0.12)",
            }}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.85, y: -20 }}
            animate={
              show
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.85, y: -20 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 180, damping: 14, delay: i * 0.08 }
            }
          >
            {s.text}
          </motion.div>
        );
      })}
    </>
  );
}

type MockupProps = {
  visible: boolean;
  phaseProgress: number;
  reduceMotion: boolean;
};

export function MockupAssembly({
  visible,
  phaseProgress,
  reduceMotion,
}: MockupProps) {
  const p = visible ? (reduceMotion ? 1 : phaseProgress) : 0;
  const bars = [0.2, 0.45, 0.7, 1].map((threshold, i) => p >= threshold);

  return (
    <div className="relative z-[5] mx-auto max-w-md space-y-3">
      {/* Header bar */}
      <motion.div
        className="flex h-9 items-center gap-2 rounded-lg border border-brown-200/90 bg-white/95 px-3 shadow-sm"
        initial={false}
        animate={
          visible
            ? { opacity: 1, y: 0 }
            : { opacity: 0.35, y: 6 }
        }
        transition={{ duration: 0.35 }}
      >
        <div className="h-6 flex-1 rounded bg-brown-100/90" />
        <div className="h-6 w-16 rounded bg-brown-200/80" />
      </motion.div>

      {/* KPI row */}
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            className="rounded-lg border border-brown-200/80 bg-white/90 p-2 shadow-sm"
            initial={false}
            animate={{
              opacity: bars[i] ? 1 : 0.25,
              scale: bars[i] ? 1 : 0.96,
            }}
            transition={{ duration: 0.35 }}
          >
            <div className="mb-2 h-2 w-2/3 rounded bg-brown-100" />
            <div className="h-6 rounded bg-gradient-to-r from-teal-100/90 to-teal-200/40" />
          </motion.div>
        ))}
      </div>

      {/* Chart + list */}
      <div className="grid grid-cols-5 gap-2">
        <motion.div
          className="col-span-3 rounded-lg border border-brown-200/80 bg-white/90 p-3 shadow-sm"
          initial={false}
          animate={{ opacity: bars[2] ? 1 : 0.3 }}
        >
          <div className="mb-3 flex h-14 items-end gap-1">
            {[40, 65, 45, 80, 55, 90].map((h, j) => (
              <motion.div
                key={j}
                className="flex-1 rounded-t bg-brown-300/70"
                initial={{ height: 0 }}
                animate={{
                  height: `${Math.min(1, p * 1.15) * h}%`,
                }}
                transition={{ duration: reduceMotion ? 0 : 0.4, delay: j * 0.05 }}
                style={{ minHeight: 4 }}
              />
            ))}
          </div>
          <div className="space-y-2">
            <div className="h-2 w-full rounded bg-brown-100" />
            <div className="h-2 w-4/5 rounded bg-brown-100" />
          </div>
        </motion.div>
        <motion.div
          className="col-span-2 space-y-2 rounded-lg border border-brown-200/80 bg-white/90 p-3 shadow-sm"
          initial={false}
          animate={{ opacity: bars[3] ? 1 : 0.3 }}
        >
          {[1, 2, 3].map((k) => (
            <div key={k} className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-brown-100" />
              <div className="flex-1 space-y-1">
                <div className="h-2 rounded bg-brown-100" />
                <div className="h-2 w-2/3 rounded bg-brown-50" />
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}
