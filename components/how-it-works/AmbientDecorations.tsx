"use client";

import { motion } from "framer-motion";
import { NetworkDiagram } from "./NetworkDiagram";
import type { AnimationPhase as Phase } from "./constants";

type Props = {
  phase: Phase;
  phaseProgress: number;
  reduceMotion: boolean;
  className?: string;
};

function FloatingRuler({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.svg
      className="pointer-events-none absolute -left-4 top-1/4 hidden h-24 w-24 text-brown-400/50 sm:-left-8 sm:block sm:h-32 sm:w-32"
      viewBox="0 0 100 100"
      fill="none"
      initial={reduceMotion ? false : { rotate: -8, y: 0, opacity: 0 }}
      animate={
        reduceMotion
          ? { opacity: 0.4 }
          : {
              rotate: [-8, -4, -10],
              y: [0, -6, 0],
              opacity: [0.35, 0.5, 0.35],
            }
      }
      transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
      aria-hidden
    >
      <rect
        x="12"
        y="28"
        width="76"
        height="18"
        rx="2"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="rgba(237, 230, 220, 0.5)"
      />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line
          key={i}
          x1={18 + i * 10}
          y1="28"
          x2={18 + i * 10}
          y2={i % 2 === 0 ? "38" : "34"}
          stroke="currentColor"
          strokeWidth="1"
        />
      ))}
    </motion.svg>
  );
}

function FloatingProtractor({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.svg
      className="pointer-events-none absolute -right-6 bottom-8 hidden h-28 w-28 text-teal-600/35 sm:-right-10 sm:block sm:h-36 sm:w-36"
      viewBox="0 0 100 100"
      fill="none"
      initial={reduceMotion ? false : { rotate: 12, y: 0, opacity: 0 }}
      animate={
        reduceMotion
          ? { opacity: 0.35 }
          : {
              rotate: [12, 18, 8],
              y: [0, 5, 0],
              opacity: [0.3, 0.45, 0.3],
            }
      }
      transition={{ repeat: Infinity, duration: 7, ease: "easeInOut", delay: 0.5 }}
      aria-hidden
    >
      <path
        d="M 20 70 A 35 35 0 0 1 80 70"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="rgba(20, 184, 166, 0.08)"
      />
      {[0, 15, 30, 45, 60].map((deg, i) => {
        const rad = ((deg - 90) * Math.PI) / 180;
        const x = 50 + 28 * Math.cos(rad);
        const y = 70 + 28 * Math.sin(rad);
        return (
          <line
            key={i}
            x1="50"
            y1="70"
            x2={x}
            y2={y}
            stroke="currentColor"
            strokeWidth={i === 2 ? 1.5 : 1}
          />
        );
      })}
    </motion.svg>
  );
}

/** Small illustrated “team” silhouettes for chalk-paper vibe */
function CollaborativeFigures({ reduceMotion }: { reduceMotion: boolean }) {
  return (
    <motion.div
      className="pointer-events-none absolute bottom-2 left-4 flex gap-3 opacity-40 sm:bottom-4 sm:left-6"
      animate={
        reduceMotion
          ? {}
          : { x: [0, 3, 0], opacity: [0.35, 0.45, 0.35] }
      }
      transition={{ repeat: Infinity, duration: 5 }}
      aria-hidden
    >
      {[0, 1, 2].map((i) => (
        <svg
          key={i}
          width="28"
          height="36"
          viewBox="0 0 24 32"
          className="text-brown-600/70"
        >
          <circle cx="12" cy="8" r="5" fill="currentColor" />
          <path
            d="M4 30 Q12 18 20 30"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      ))}
    </motion.div>
  );
}

export function AmbientDecorations({
  phase,
  phaseProgress,
  reduceMotion,
  className = "",
}: Props) {
  const ambientOn =
    phase === "brainstorm" ||
    phase === "build" ||
    phase === "reveal" ||
    reduceMotion;

  if (!ambientOn && phase !== "canvas") {
    return null;
  }

  const netActive =
    phase === "brainstorm" ||
    phase === "build" ||
    phase === "reveal" ||
    reduceMotion;

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-2xl ${className}`}
    >
      <FloatingRuler reduceMotion={reduceMotion} />
      <FloatingProtractor reduceMotion={reduceMotion} />
      <CollaborativeFigures reduceMotion={reduceMotion} />
      <div className="absolute inset-0 opacity-90">
        <NetworkDiagram
          active={netActive}
          phaseProgress={phaseProgress}
          reduceMotion={reduceMotion}
        />
      </div>
      {phase === "reveal" && !reduceMotion && (
        <motion.div
          className="absolute inset-0 bg-gradient-to-t from-emerald-400/10 via-transparent to-transparent"
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.6, 0.2] }}
          transition={{ duration: 1.2 }}
        />
      )}
    </div>
  );
}
