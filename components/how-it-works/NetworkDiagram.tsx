"use client";

import { motion } from "framer-motion";

type Props = {
  active: boolean;
  phaseProgress: number;
  reduceMotion: boolean;
  className?: string;
};

/** Animated nodes + dashed connectors (SVG). */
export function NetworkDiagram({
  active,
  phaseProgress,
  reduceMotion,
  className = "",
}: Props) {
  const draw = active ? (reduceMotion ? 1 : Math.min(1, phaseProgress * 1.4)) : 0;

  const paths = [
    "M 20 80 Q 120 30 220 75",
    "M 220 75 Q 300 120 380 60",
    "M 80 160 Q 180 130 280 170",
  ];

  return (
    <svg
      className={`pointer-events-none absolute inset-0 h-full w-full overflow-visible ${className}`}
      viewBox="0 0 400 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {paths.map((d, i) => (
        <motion.path
          key={i}
          d={d}
          stroke="#8B7355"
          strokeWidth={1.5}
          strokeDasharray="6 5"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{
            pathLength: draw,
            opacity: active ? 0.35 + draw * 0.35 : 0,
          }}
          transition={{ duration: reduceMotion ? 0 : 1.1, delay: i * 0.15 }}
        />
      ))}
      {[
        { cx: 20, cy: 80 },
        { cx: 220, cy: 75 },
        { cx: 380, cy: 60 },
        { cx: 80, cy: 160 },
        { cx: 280, cy: 170 },
      ].map((c, i) => (
        <motion.circle
          key={`n-${i}`}
          cx={c.cx}
          cy={c.cy}
          r={5}
          fill="#14B8A6"
          stroke="#8B7355"
          strokeWidth={1}
          initial={{ scale: 0, opacity: 0 }}
          animate={{
            scale: draw > 0.2 + i * 0.12 ? 1 : 0,
            opacity: active ? 0.85 : 0,
          }}
          transition={{ type: "spring", stiffness: 260, damping: 18 }}
        />
      ))}
    </svg>
  );
}
