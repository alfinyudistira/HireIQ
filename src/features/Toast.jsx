import { useEffect, useRef, useCallback, useState } from "react";
import { motion, useReducedMotion, AnimatePresence } from "framer-motion";
import { X, AlertTriangle, CheckCircle2, Info, AlertCircle } from "lucide-react";

/* ─────────────── SINGLE TOAST ─────────────── */
export function Toast({
  message,
  color = "var(--gold)",
  tone,
  onDone,
  duration = 2800,
  dismissible = true,
  action,
  icon,
}) {
  const reduce = useReducedMotion();
  const onDoneRef = useRef(onDone);
  const [paused, setPaused] = useState(false);
  const elapsedRef = useRef(0);
  const startRef = useRef(Date.now());
  const timerRef = useRef(null);

  /* Keep latest onDone without restarting timer */
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  /* Auto-dismiss with pause-on-hover */
  useEffect(() => {
    if (paused) return;

    const remaining = Math.max(0, duration - elapsedRef.current);
    startRef.current = Date.now();
    timerRef.current = setTimeout(() => {
      onDoneRef.current?.();
    }, remaining);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      elapsedRef.current += Date.now() - startRef.current;
    };
  }, [duration, paused, message]);

  /* Reset elapsed when message changes */
  useEffect(() => {
    elapsedRef.current = 0;
    startRef.current = Date.now();
  }, [message]);

  /* Resolve tone → color + icon */
  const toneMap = {
    success: { fg: "var(--ok-fg)", icon: CheckCircle2 },
    warn: { fg: "var(--warn-fg)", icon: AlertTriangle },
    error: { fg: "var(--err-fg)", icon: AlertCircle },
    info: { fg: "var(--info-fg)", icon: Info },
  };
  const toneMeta = tone ? toneMap[tone] : null;
  const resolvedColor = toneMeta ? toneMeta.fg : color;
  const Icon = icon || toneMeta?.icon;

  const handleDismiss = useCallback(() => {
    onDoneRef.current?.();
  }, []);

  /* Keyboard: Escape to close */
  useEffect(() => {
    if (!dismissible) return;
    const onKey = (e) => {
      if (e.key === "Escape") handleDismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismissible, handleDismiss]);

  return (
    <motion.div
      role="status"
      aria-live="polite"
      aria-atomic="true"
      initial={
        reduce
          ? { opacity: 0, x: "-50%" }
          : { opacity: 0, y: 28, x: "-50%", scale: 0.96 }
      }
      animate={
        reduce
          ? { opacity: 1, x: "-50%" }
          : { opacity: 1, y: 0, x: "-50%", scale: 1 }
      }
      exit={
        reduce
          ? { opacity: 0, x: "-50%" }
          : { opacity: 0, y: 14, x: "-50%", scale: 0.97 }
      }
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      style={{
        position: "fixed",
        bottom: "1.75rem",
        left: "50%",
        maxWidth: "calc(100vw - 2rem)",
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        background: "var(--surface-glass-strong)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        border: "1px solid var(--border-subtle)",
        borderLeft: `3px solid ${resolvedColor}`,
        borderRadius: 12,
        padding: "0.7rem 0.95rem 0.7rem 1rem",
        color: "var(--n-f0eae0)",
        fontFamily: "var(--font-sans)",
        fontSize: "0.82rem",
        fontWeight: 500,
        lineHeight: 1.4,
        zIndex: 9999,
        boxShadow: "0 14px 36px rgba(0, 0, 0, 0.38)",
      }}
    >
      {Icon ? (
        <Icon
          size={15}
          strokeWidth={2}
          style={{ color: resolvedColor, flexShrink: 0 }}
          aria-hidden="true"
        />
      ) : (
        <span
          aria-hidden="true"
          style={{
            width: 7,
            height: 7,
            borderRadius: "50%",
            background: resolvedColor,
            flexShrink: 0,
          }}
        />
      )}

      <span>{message}</span>

      {action && (
        <button
          type="button"
          onClick={action.onClick}
          style={{
            background: "var(--gold-soft)",
            border: `1px solid ${resolvedColor}`,
            color: resolvedColor,
            padding: "4px 10px",
            borderRadius: 8,
            fontSize: "0.72rem",
            fontWeight: 600,
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
            flexShrink: 0,
          }}
        >
          {action.label}
        </button>
      )}

      {dismissible && (
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Tutup notifikasi"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            background: "transparent",
            border: "none",
            color: "var(--n-888)",
            padding: 2,
            marginLeft: 2,
            cursor: "pointer",
            flexShrink: 0,
            borderRadius: 6,
          }}
        >
          <X size={14} />
        </button>
      )}
    </motion.div>
  );
}

/* ─────────────── TOAST CONTAINER (multi-stack) ─────────────── */
export function ToastContainer({ toasts, onDismiss }) {
  return (
    <div
      style={{
        position: "fixed",
        bottom: "1.75rem",
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        flexDirection: "column-reverse",
        gap: 8,
        zIndex: 9999,
        pointerEvents: "none",
      }}
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((t, i) => (
          <div
            key={t.id}
            style={{
              pointerEvents: "auto",
              transform: `scale(${1 - Math.min(i * 0.04, 0.15)})`,
              transformOrigin: "bottom center",
              opacity: i > 2 ? 0.6 : 1,
              transition: "transform 0.2s ease, opacity 0.2s ease",
            }}
          >
            <Toast
              message={t.message}
              color={t.color}
              tone={t.tone}
              duration={t.duration}
              action={t.action}
              onDone={() => onDismiss(t.id)}
            />
          </div>
        ))}
      </AnimatePresence>
    </div>
  );
}
