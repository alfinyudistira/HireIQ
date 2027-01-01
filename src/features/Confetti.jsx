import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const COLORS = [
  "#C8A97E", // gold
  "#74C476", // green
  "#6BAED6", // blue
  "#9B8EC4", // purple
  "#E8835A", // orange
  "#EAD2AB", // gold-bright
];

/* Presets by intensity */
const PRESETS = {
  subtle: { count: 18, spread: 8, sizeMin: 5, sizeMax: 8 },
  normal: { count: 36, spread: 14, sizeMin: 6, sizeMax: 10 },
  big: { count: 72, spread: 22, sizeMin: 7, sizeMax: 13 },
};

/**
 * Confetti — celebratory confetti burst.
 * @param {number} [count]      Number of pieces (default 36)
 * @param {string} [preset]     "subtle" | "normal" | "big"
 * @param {number} [originX=50] Origin X in vw (0-100) — where burst starts
 * @param {number} [duration=2.6] Base duration (seconds)
 */
export function Confetti({
  count,
  preset = "normal",
  originX = 50,
  duration = 2.6,
}) {
  const reduce = useReducedMotion();
  const presetMeta = PRESETS[preset] || PRESETS.normal;
  const pieceCount = count ?? presetMeta.count;

  const pieces = useMemo(
    () =>
      Array.from({ length: pieceCount }, (_, i) => {
        const size =
          presetMeta.sizeMin +
          Math.random() * (presetMeta.sizeMax - presetMeta.sizeMin);
        return {
          id: i,
          // Spread from originX with slight variance so pieces fan out
          x: originX + (Math.random() - 0.5) * 6,
          drift: (Math.random() - 0.5) * presetMeta.spread,
          delay: Math.random() * 0.45,
          pieceDuration: duration * (0.8 + Math.random() * 0.35),
          size,
          rotate:
            (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 360),
          color: COLORS[i % COLORS.length],
          round: Math.random() > 0.6,
          // Occasional glint
          glint: Math.random() > 0.85,
        };
      }),
    [pieceCount, originX, duration, presetMeta]
  );

  if (reduce) return null;

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 9998,
      }}
    >
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          initial={{
            y: -20,
            x: `${p.x}vw`,
            opacity: 0,
            rotate: 0,
            scale: 0.6,
          }}
          animate={{
            y: "110vh",
            x: `${p.x + p.drift}vw`,
            opacity: [0, 1, 1, 0],
            rotate: p.rotate,
            scale: 1,
          }}
          transition={{
            duration: p.pieceDuration,
            delay: p.delay,
            ease: [0.3, 0.7, 0.4, 1],
            opacity: {
              duration: p.pieceDuration,
              delay: p.delay,
              times: [0, 0.08, 0.85, 1],
            },
          }}
          style={{
            position: "absolute",
            width: p.size,
            height: p.round ? p.size : p.size * 0.65,
            borderRadius: p.round ? "50%" : 2,
            background: p.color,
            boxShadow: p.glint
              ? `0 0 8px ${p.color}, 0 0 2px rgba(255,255,255,0.6)`
              : undefined,
          }}
        />
      ))}
    </div>
  );
}
