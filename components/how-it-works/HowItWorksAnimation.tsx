"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CollaborativeCanvas } from "./CollaborativeCanvas";
import { CollaborationCursors } from "./CollaborationCursors";
import { VideoCallTiles } from "./VideoCallTiles";
import { LOOP_MS, PHASE_MS, joinProgressAt, phaseAtTime, timeInPhase } from "./constants";

function CelebrationBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div
      className="pointer-events-none absolute left-1/2 top-1/3 z-20 -translate-x-1/2"
      aria-hidden
    >
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const d = 36 + (i % 4) * 14;
        return (
          <motion.span
            key={i}
            className="absolute h-2 w-2 rounded-sm bg-gradient-to-br from-teal-300 to-amber-200"
            initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
            animate={{
              opacity: [0, 1, 0],
              scale: [0, 1, 0.5],
              x: Math.cos(a) * d,
              y: Math.sin(a) * d,
            }}
            transition={{ duration: 0.85, delay: i * 0.02, ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}

function useCycleTime(enabled: boolean) {
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    const id = window.setInterval(() => setT((p) => (p + 50 >= LOOP_MS ? 0 : p + 50)), 50);
    return () => window.clearInterval(id);
  }, [enabled]);
  return t;
}

function activeSpeakerAt(ms: number) {
  const s = PHASE_MS.join + PHASE_MS.canvas;
  const e = s + PHASE_MS.brainstorm + PHASE_MS.build + PHASE_MS.reveal;
  if (ms < s || ms >= e) return ms < PHASE_MS.join ? -1 : 0;
  return Math.floor((ms - s) / 2200) % 4;
}

/** Live collaboration demo: shared canvas with circular participant bubbles overlaid. */
export function HowItWorksAnimation() {
  const reduceMotion = Boolean(useReducedMotion());
  const t = useCycleTime(!reduceMotion);
  const phase = phaseAtTime(t);
  const phaseProgress = timeInPhase(t);
  const joinProgress = joinProgressAt(t);
  const speaker = activeSpeakerAt(t);
  const revealBurst = phase === "reveal" && phaseProgress < 0.45;
  const resolvedPhase = reduceMotion ? "reveal" : phase;
  const resolvedProgress = reduceMotion ? 1 : phaseProgress;
  const resolvedJoin = reduceMotion ? 1 : joinProgress;
  const resolvedSpeaker = reduceMotion ? 0 : speaker;

  const stage = (
    <div className="relative mx-auto w-full max-w-5xl">
      <CollaborativeCanvas
        phase={resolvedPhase}
        phaseProgress={resolvedProgress}
        reduceMotion={reduceMotion}
        floatingOverlay={
          <>
            <CollaborationCursors
              phase={resolvedPhase}
              phaseProgress={resolvedProgress}
              reduceMotion={reduceMotion}
            />
            <CelebrationBurst active={!reduceMotion && revealBurst} />
            <VideoCallTiles
              joinProgress={resolvedJoin}
              activeSpeaker={resolvedSpeaker}
              reduceMotion={reduceMotion}
            />
          </>
        }
      />
    </div>
  );

  if (reduceMotion) {
    return (
      <div>
        <p className="sr-only">Static preview: collaboration on a shared canvas with teammates.</p>
        {stage}
      </div>
    );
  }

  return (
    <div className="relative">
      {stage}
      <motion.div
        className="mt-6 rounded-xl border border-brown-200/80 bg-gradient-to-r from-brown-50/50 via-teal-50/30 to-brown-50/50 px-4 py-3 text-center text-xs text-brown-600 sm:text-sm"
        animate={{ opacity: phase === "reset" ? 0.5 : 1 }}
        transition={{ duration: 0.4 }}
      >
        Ideas connect in real time — from first sticky note to demo-ready mockup.
      </motion.div>
    </div>
  );
}
