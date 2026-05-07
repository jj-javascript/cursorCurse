"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  MEMBER_NAMES,
  MEMBER_PORTRAITS,
  VIDEO_TILE_BACKGROUNDS,
} from "./constants";

type Props = {
  /** Local time within join phase 0–1 */
  joinProgress: number;
  /** Which tile index is “speaking” (pulses); -1 = none */
  activeSpeaker: number;
  reduceMotion: boolean;
  className?: string;
};

const JOIN_STAGGER_MS = 900;

/** Corner positions so bubbles sit over the board like live video (clear “Demo ready” badge). */
const OVERLAY_POSITIONS = [
  "top-4 left-3 sm:top-5 sm:left-6",
  "top-4 right-3 sm:top-5 sm:right-6",
  "bottom-16 left-3 sm:bottom-20 sm:left-6",
  "bottom-16 right-3 sm:bottom-20 sm:right-6",
];

export function VideoCallTiles({
  joinProgress,
  activeSpeaker,
  reduceMotion,
  className = "",
}: Props) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 z-30 ${className}`}
      aria-hidden
    >
      {MEMBER_NAMES.map((name, index) => {
        const delay = index * (JOIN_STAGGER_MS / 5000);
        const visible =
          reduceMotion ? true : joinProgress >= delay || joinProgress >= 0.99;
        const bg = VIDEO_TILE_BACKGROUNDS[index % VIDEO_TILE_BACKGROUNDS.length];
        const pos = OVERLAY_POSITIONS[index] ?? OVERLAY_POSITIONS[0];

        return (
          <motion.div
            key={name}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.85 }}
            animate={
              visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.85 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 280, damping: 22, delay: index * 0.12 }
            }
            className={`absolute ${pos}`}
          >
            <div
              className="relative flex flex-col items-center"
              style={{ willChange: "transform" }}
            >
              {/* Pastel ring + circular video */}
              <div
                className="rounded-full p-[3px] shadow-lg ring-2 ring-white/90"
                style={{ background: bg }}
              >
                <motion.div
                  className="relative h-12 w-12 overflow-hidden rounded-full border-2 border-white sm:h-14 sm:w-14 md:h-16 md:w-16"
                  animate={
                    reduceMotion
                      ? {}
                      : activeSpeaker >= 0 && activeSpeaker === index
                        ? {
                            boxShadow: [
                              "0 4px 16px rgba(43, 24, 16, 0.15)",
                              "0 4px 22px rgba(20, 184, 166, 0.45)",
                              "0 4px 16px rgba(43, 24, 16, 0.15)",
                            ],
                          }
                        : { boxShadow: "0 4px 16px rgba(43, 24, 16, 0.15)" }
                  }
                  transition={
                    reduceMotion
                      ? {}
                      : { repeat: Infinity, duration: 2.4, ease: "easeInOut" }
                  }
                >
                  <Image
                    src={MEMBER_PORTRAITS[index]}
                    alt=""
                    width={128}
                    height={128}
                    className="h-full w-full object-cover"
                    sizes="64px"
                    unoptimized
                  />
                </motion.div>
              </div>
              {visible && !reduceMotion && (
                <motion.span
                  className="pointer-events-none absolute -right-0.5 -top-0.5 z-10 h-2.5 w-2.5 rounded-full border-2 border-white bg-teal-500 shadow-[0_0_10px_rgba(20,184,166,0.85)]"
                  initial={{ scale: 0 }}
                  animate={{ scale: [0, 1.15, 1] }}
                  transition={{ duration: 0.45, delay: index * 0.12 }}
                />
              )}
              <span className="pointer-events-none mt-1 max-w-[5.5rem] truncate rounded-full border border-brown-200/90 bg-white/95 px-2 py-0.5 text-center text-[9px] font-semibold leading-tight text-brown-800 shadow-sm sm:max-w-[6.5rem] sm:text-[10px]">
                {name.split(" ")[0]}
              </span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
