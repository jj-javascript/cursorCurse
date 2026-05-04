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

export function VideoCallTiles({
  joinProgress,
  activeSpeaker,
  reduceMotion,
  className = "",
}: Props) {
  return (
    <div
      className={`grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4 ${className}`}
      aria-hidden
    >
      {MEMBER_NAMES.map((name, index) => {
        const delay = index * (JOIN_STAGGER_MS / 5000);
        const visible =
          reduceMotion ? true : joinProgress >= delay || joinProgress >= 0.99;
        const bg = VIDEO_TILE_BACKGROUNDS[index % VIDEO_TILE_BACKGROUNDS.length];

        return (
          <motion.div
            key={name}
            initial={reduceMotion ? false : { opacity: 0, scale: 0.92, y: 12 }}
            animate={
              visible
                ? { opacity: 1, scale: 1, y: 0 }
                : { opacity: 0, scale: 0.92, y: 12 }
            }
            transition={
              reduceMotion
                ? { duration: 0 }
                : { type: "spring", stiffness: 260, damping: 22, delay: index * 0.12 }
            }
            className="relative overflow-hidden rounded-xl border border-brown-200/80 shadow-md ring-1 ring-white/60"
            style={{ background: bg }}
          >
            {/* Notification ping on join */}
            {visible && !reduceMotion && (
              <motion.span
                className="pointer-events-none absolute right-2 top-2 h-2 w-2 rounded-full bg-teal-500 shadow-[0_0_8px_rgba(20,184,166,0.8)]"
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.2, 1] }}
                transition={{ duration: 0.45, delay: index * 0.12 }}
              />
            )}
            <div className="flex flex-col items-center gap-2 p-3 sm:p-4">
              <motion.div
                className="relative h-14 w-14 overflow-hidden rounded-full border-2 border-white shadow-lg ring-2 ring-brown-200/50 sm:h-16 sm:w-16"
                animate={
                  reduceMotion
                    ? {}
                    : activeSpeaker >= 0 && activeSpeaker === index
                      ? {
                          boxShadow: [
                            "0 8px 24px rgba(43, 24, 16, 0.12)",
                            "0 8px 28px rgba(20, 184, 166, 0.35)",
                            "0 8px 24px rgba(43, 24, 16, 0.12)",
                          ],
                        }
                      : {}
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
              <p className="w-full truncate text-center text-xs font-medium text-brown-800 sm:text-sm">
                {name.split(" ")[0]}
              </p>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
