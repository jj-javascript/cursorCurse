"use client";

import { motion } from "framer-motion";
import { AnimatedStickyNotes, MockupAssembly } from "./AnimatedElements";
import { AmbientDecorations } from "./AmbientDecorations";
import type { AnimationPhase as Phase } from "./constants";

type Props = {
  phase: Phase;
  phaseProgress: number;
  reduceMotion: boolean;
  className?: string;
};

export function CollaborativeCanvas({
  phase,
  phaseProgress,
  reduceMotion,
  className = "",
}: Props) {
  const showBoard =
    phase !== "join" || phaseProgress > 0.85 || reduceMotion;
  const brainstormActive = phase === "brainstorm" || phase === "build" || phase === "reveal";
  const buildActive = phase === "build" || phase === "reveal";

  return (
    <div
      className={`relative mx-auto w-full max-w-3xl ${className}`}
      aria-hidden
    >
      {/* Soft ambient glow */}
      <div
        className="pointer-events-none absolute -inset-4 rounded-3xl opacity-60 blur-2xl"
        style={{
          background:
            "radial-gradient(ellipse at 50% 40%, rgba(20, 184, 166, 0.18), transparent 55%)",
        }}
      />

      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 28, scale: 0.98 }}
        animate={
          showBoard
            ? { opacity: 1, y: 0, scale: 1 }
            : { opacity: 0, y: 28, scale: 0.98 }
        }
        transition={
          reduceMotion ? { duration: 0 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
        }
        className="relative overflow-hidden rounded-2xl border border-brown-200 bg-gradient-to-b from-brown-50 to-brown-100/90 shadow-xl ring-1 ring-white/80"
      >
        {/* Chalk / paper texture overlay */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-multiply"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.35'/%3E%3C/svg%3E")`,
          }}
        />

        {/* Canvas chrome */}
        <div className="flex items-center justify-between border-b border-brown-200/80 bg-brown-100/80 px-4 py-2.5">
          <div className="flex gap-1.5">
            {["bg-red-400/90", "bg-amber-400/90", "bg-emerald-500/90"].map(
              (c, i) => (
                <span
                  key={i}
                  className={`h-2.5 w-2.5 rounded-full ${c} shadow-inner`}
                />
              ),
            )}
          </div>
          <span className="text-xs font-medium text-brown-600">
            Shared canvas · Ideata
          </span>
          <span className="w-12" />
        </div>

        <div className="relative min-h-[200px] p-4 sm:min-h-[240px] sm:p-6">
          <AmbientDecorations
            phase={phase}
            phaseProgress={phaseProgress}
            reduceMotion={reduceMotion}
          />
          <MockupAssembly
            visible={buildActive}
            phaseProgress={phaseProgress}
            reduceMotion={reduceMotion}
          />

          {brainstormActive && (
            <AnimatedStickyNotes
              phase={phase}
              phaseProgress={phaseProgress}
              reduceMotion={reduceMotion}
            />
          )}

          {/* Final badge */}
          <motion.div
            className="pointer-events-none absolute bottom-3 right-3 sm:bottom-4 sm:right-4"
            initial={false}
            animate={
              phase === "reveal"
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.9, y: 8 }
            }
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/80 bg-emerald-50/95 px-3 py-1.5 text-xs font-semibold text-emerald-900 shadow-md ring-1 ring-white/80">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-500" />
              Demo ready
            </span>
          </motion.div>
        </div>
      </motion.div>
    </div>
  );
}
