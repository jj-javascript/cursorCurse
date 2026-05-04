"use client";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { CollaborativeCanvas } from "./CollaborativeCanvas";
import { VideoCallTiles } from "./VideoCallTiles";
import { LOOP_MS, PHASE_MS, joinProgressAt, phaseAtTime, timeInPhase } from "./constants";

function CelebrationBurst({ active }: { active: boolean }) {
  if (!active) return null;
  return (
    <div className="pointer-events-none absolute left-1/2 top-1/3 z-20 -translate-x-1/2" aria-hidden>
      {Array.from({ length: 16 }, (_, i) => {
        const a = (i / 16) * Math.PI * 2;
        const d = 36 + (i % 4) * 14;
        return (
          <motion.span
            key={i}
            className="absolute h-2 w-2 rounded-sm bg-gradient-to-br from-teal-300 to-amber-200"
            initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
            animate={{ opacity: [0, 1, 0], scale: [0, 1, 0.5], x: Math.cos(a) * d, y: Math.sin(a) * d }}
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

export function HowItWorksAnimation() {
  const reduceMotion = Boolean(useReducedMotion());
  const t = useCycleTime(!reduceMotion);
  const phase = phaseAtTime(t);
  const phaseProgress = timeInPhase(t);
  const joinProgress = joinProgressAt(t);
  const speaker = activeSpeakerAt(t);
  const revealBurst = phase === "reveal" && phaseProgress < 0.45;

  if (reduceMotion) {
    return (
      <div className="space-y-8">
        <p className="sr-only">Static preview: collaboration sequence.</p>
        <VideoCallTiles joinProgress={1} activeSpeaker={0} reduceMotion />
        <CollaborativeCanvas phase="reveal" phaseProgress={1} reduceMotion />
        <ol className="mx-auto grid max-w-3xl gap-6 sm:grid-cols-3">
          {[
            { s: "01", t: "Capture", b: "Add ideas as cards. Tag, comment, and attach context." },
            { s: "02", t: "Align", b: "Vote and prioritize as a team. See what matters most." },
            { s: "03", t: "Execute", b: "Convert top ideas into tasks and track progress." },
          ].map((x) => (
            <li key={x.s} className="rounded-xl border border-brown-200 bg-brown-50/90 p-5 shadow-sm">
              <span className="text-sm font-medium text-brown-500">{x.s}</span>
              <h3 className="mt-1 text-lg font-semibold text-brown-900">{x.t}</h3>
              <p className="mt-2 text-sm text-brown-600">{x.b}</p>
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    <div className="relative space-y-8">
      <div className="lg:grid lg:gap-10 xl:grid-cols-[1fr_2fr] xl:items-start">
        <div className="mb-6 xl:mb-0">
          <VideoCallTiles joinProgress={joinProgress} activeSpeaker={speaker} reduceMotion={false} />
        </div>
        <div className="relative min-h-[280px] sm:min-h-[320px]">
          <CollaborativeCanvas phase={phase} phaseProgress={phaseProgress} reduceMotion={false} />
          <CelebrationBurst active={revealBurst} />
        </div>
      </div>
      <motion.div
        className="hidden rounded-xl border border-brown-200/80 bg-gradient-to-r from-brown-50/50 via-teal-50/30 to-brown-50/50 px-4 py-3 text-center text-xs text-brown-600 lg:block"
        animate={{ opacity: phase === "reset" ? 0.5 : 1 }}
        transition={{ duration: 0.4 }}
      >
        Ideas connect in real time — from first sticky note to demo-ready mockup.
      </motion.div>
    </div>
  );
}
