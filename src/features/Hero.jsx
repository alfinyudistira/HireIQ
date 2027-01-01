import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import {
  motion,
  useReducedMotion,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import {
  ArrowRight, Layers, Target, Globe, CalendarDays,
  RotateCcw, Sparkles, Check, ShieldCheck, BarChart3,
  FileDown, Clock, TrendingUp, TrendingDown, Minus,
  AlertTriangle,
} from "lucide-react";

const PILLARS = [
  { icon: Target, label: "8 Competencies", tab: "calculator" },
  { icon: Layers, label: "T-Shaped Scoring", tab: "calculator" },
  { icon: Globe, label: "D&I Dashboard", tab: "di" },
  { icon: CalendarDays, label: "90-Day Blueprint", tab: "onboarding" },
];

const HIGHLIGHTS = [
  { icon: BarChart3, title: "10 Integrated Modules", desc: "Pipeline to Executive BI" },
  { icon: ShieldCheck, title: "Research-Backed", desc: "Non-compensatory logic" },
  { icon: FileDown, title: "Export Ready", desc: "CSV, JSON & Print PDF" },
];

/* ─── Animated counter hook ─── */
function useAnimatedNumber(value, duration = 800) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduce || prevRef.current === value) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const from = prevRef.current;
    const to = value;
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) raf = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, duration, reduce]);

  return display;
}

/* ─── Relative time helper ─── */
function relativeTime(date) {
  if (!date) return null;
  const diff = Date.now() - date.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} hari lalu`;
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/* ─── Component ─── */
export function Hero({ onStart, stats = {}, onReset, onNavigate }) {
  const reduce = useReducedMotion();
  const [confirmReset, setConfirmReset] = useState(false);
  const [justReset, setJustReset] = useState(false);
  const [lastSession, setLastSession] = useState(null);

  const resetTimerRef = useRef(null);
  const justResetTimerRef = useRef(null);

  const total = Number(stats?.total) || 0;
  const strongHires = Number(stats?.strongHires) || 0;
  const avgScore = Number(stats?.avgScore) || 0;

  const totalAnim = useAnimatedNumber(total);
  const strongAnim = useAnimatedNumber(strongHires);
  const avgAnim = useAnimatedNumber(avgScore);

  /* Mouse parallax (spring-damped, off for reduced-motion + touch) */
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const px = useSpring(rawX, { stiffness: 55, damping: 22 });
  const py = useSpring(rawY, { stiffness: 55, damping: 22 });
  const gridX = useTransform(px, (v) => v * 18);
  const gridY = useTransform(py, (v) => v * 18);
  const glowX = useTransform(px, (v) => v * -22);
  const glowY = useTransform(py, (v) => v * -22);

  const handlePointerMove = (e) => {
    if (reduce) return;
    if (e.pointerType === "touch") return;
    rawX.set(e.clientX / window.innerWidth - 0.5);
    rawY.set(e.clientY / window.innerHeight - 0.5);
  };
  const handlePointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  /* Last session timestamp */
  useEffect(() => {
    try {
      const ts = localStorage.getItem("pulse_last_session");
      if (ts) setLastSession(new Date(ts));
    } catch {}
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
      if (justResetTimerRef.current) clearTimeout(justResetTimerRef.current);
    };
  }, []);

  /* Start handler */
  const handleStart = useCallback(() => {
    try {
      localStorage.setItem("pulse_last_session", new Date().toISOString());
    } catch {}
    onStart?.();
  }, [onStart]);

  /* Enter key to start */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Enter") return;
      const t = e.target;
      if (
        t instanceof HTMLElement &&
        (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"].includes(t.tagName))
      ) {
        return;
      }
      e.preventDefault();
      handleStart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleStart]);

  /* Two-step reset */
  const handleReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      resetTimerRef.current = setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    setConfirmReset(false);
    onReset?.();
    setJustReset(true);
    justResetTimerRef.current = setTimeout(() => setJustReset(false), 2000);
  };

  /* Chip navigation */
  const handleChipNav = (tab) => {
    if (!onNavigate) return;
    handleStart();
    setTimeout(() => onNavigate(tab), 60);
  };

  /* Animations */
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: reduce ? { duration: 0 } : { staggerChildren: 0.08, delayChildren: 0.06 },
    },
  };

  const item = {
    hidden: reduce ? { opacity: 1, y: 0 } : { opacity: 0, y: 18 },
    show: {
      opacity: 1,
      y: 0,
      transition: { duration: reduce ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] },
    },
  };

  /* Score trend indicator */
  const trend = avgScore >= 4 ? "high" : avgScore >= 2.5 ? "mid" : "low";
  const TrendIcon = trend === "high" ? TrendingUp : trend === "low" ? TrendingDown : Minus;
  const trendColor =
    trend === "high" ? "var(--ok-fg)" : trend === "low" ? "var(--warn-fg)" : "var(--n-999)";
  const trendLabel = trend === "high" ? "Kuat" : trend === "low" ? "Lemah" : "Sedang";

  return (
    <section
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        position: "relative",
        isolation: "isolate",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        textAlign: "center",
        padding: "3.5rem 1.5rem 2.5rem",
        overflow: "hidden",
        background: "var(--n-0d0d0d)",
      }}
    >
      {/* Glow layer with parallax */}
      <motion.div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: -60,
          zIndex: -2,
          background:
            "radial-gradient(ellipse 68% 48% at 50% -6%, var(--gold-glow) 0%, transparent 62%), radial-gradient(ellipse 46% 36% at 82% 85%, rgba(107, 174, 214, 0.09) 0%, transparent 60%)",
          x: glowX,
          y: glowY,
        }}
      />

      {/* Floating orbs (only when motion allowed) */}
      {!reduce && (
        <>
          <motion.div
            aria-hidden="true"
            style={{
              position: "absolute",
              top: "18%",
              left: "12%",
              width: 240,
              height: 240,
              borderRadius: "50%",
              background: "radial-gradient(circle, var(--gold-soft) 0%, transparent 70%)",
              filter: "blur(28px)",
              zIndex: -1,
              pointerEvents: "none",
            }}
            animate={{ y: [0, -18, 0], x: [0, 10, 0], opacity: [0.55, 0.85, 0.55] }}
            transition={{ duration: 11, repeat: Infinity, ease: "easeInOut" }}
          />
          <motion.div
            aria-hidden="true"
            style={{
              position: "absolute",
              bottom: "14%",
              right: "10%",
              width: 300,
              height: 300,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(107, 174, 214, 0.14) 0%, transparent 70%)",
              filter: "blur(34px)",
              zIndex: -1,
              pointerEvents: "none",
            }}
            animate={{ y: [0, 16, 0], x: [0, -12, 0], opacity: [0.5, 0.8, 0.5] }}
            transition={{ duration: 14, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
          />
        </>
      )}

      {/* Grid with parallax */}
      <motion.div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: -40,
          zIndex: -1,
          backgroundImage:
            "linear-gradient(var(--border-subtle) 1px, transparent 1px), linear-gradient(90deg, var(--border-subtle) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse 68% 60% at 50% 42%, #000 18%, transparent 76%)",
          WebkitMaskImage: "radial-gradient(ellipse 68% 60% at 50% 42%, #000 18%, transparent 76%)",
          opacity: 0.45,
          pointerEvents: "none",
          x: gridX,
          y: gridY,
        }}
      />

      {/* Vignette */}
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          inset: 0,
          zIndex: 0,
          background: "radial-gradient(ellipse at center, transparent 42%, var(--n-0d0d0d) 100%)",
          opacity: 0.6,
          pointerEvents: "none",
        }}
      />

      <motion.div
        variants={container}
        initial="hidden"
        animate="show"
        style={{ maxWidth: 820, width: "100%", margin: "0 auto", position: "relative", zIndex: 1 }}
      >
        {/* Eyebrow pill */}
        <motion.div variants={item} style={{ marginBottom: "1.6rem" }}>
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "0.42rem 1rem",
              borderRadius: 99,
              border: "1px solid var(--gold-border)",
              background: "var(--gold-soft)",
              backdropFilter: "blur(12px)",
              WebkitBackdropFilter: "blur(12px)",
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              fontWeight: 600,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            <Sparkles size={13} strokeWidth={2} />
            <span>HireIQ · Hiring Intelligence Suite</span>
          </span>
        </motion.div>

        {/* Welcome back */}
        {lastSession && total > 0 && (
          <motion.div
            variants={item}
            style={{
              marginBottom: "1rem",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--n-999)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              letterSpacing: "0.04em",
            }}
          >
            <Clock size={11} strokeWidth={1.9} />
            <span>Sesi terakhir {relativeTime(lastSession)}</span>
          </motion.div>
        )}

        {/* Headline */}
        <motion.h1
          variants={item}
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(2.75rem, 8.2vw, 5.6rem)",
            color: "var(--n-f0eae0)",
            fontWeight: 600,
            lineHeight: 1.06,
            letterSpacing: "-0.03em",
            margin: "0 0 1.4rem",
          }}
        >
          Hiring Intelligence
          <br />
          <span
            style={{
              background:
                "linear-gradient(120deg, var(--gold) 0%, var(--gold-bright) 52%, var(--gold) 100%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Platform
          </span>
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          variants={item}
          style={{
            color: "var(--n-aaa)",
            fontFamily: "var(--font-sans)",
            fontSize: "clamp(0.98rem, 1.5vw, 1.12rem)",
            maxWidth: 560,
            lineHeight: 1.68,
            margin: "0 auto 2.25rem",
          }}
        >
          An interactive HR decision suite combining structured competency scoring, talent
          pipeline analytics, and executive reporting — built on science-backed hiring logic.
        </motion.p>

        {/* Feature chips */}
        <motion.div
          variants={item}
          style={{
            display: "flex",
            gap: "0.65rem",
            justifyContent: "center",
            flexWrap: "wrap",
            marginBottom: "2.5rem",
          }}
        >
          {PILLARS.map(({ icon: Icon, label, tab }) => (
            <motion.button
              key={label}
              type="button"
              onClick={() => handleChipNav(tab)}
              disabled={!onNavigate}
              whileHover={reduce || !onNavigate ? undefined : { y: -2, borderColor: "var(--gold)" }}
              whileTap={reduce || !onNavigate ? undefined : { scale: 0.97 }}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 7,
                padding: "0.48rem 0.95rem",
                borderRadius: 99,
                background: "var(--surface-glass)",
                border: "1px solid var(--border-subtle)",
                backdropFilter: "blur(10px)",
                WebkitBackdropFilter: "blur(10px)",
                color: "var(--n-ccc)",
                fontFamily: "var(--font-sans)",
                fontSize: "0.78rem",
                fontWeight: 500,
                cursor: onNavigate ? "pointer" : "default",
                transition: "border-color 0.2s ease, color 0.2s ease",
              }}
            >
              <Icon size={13} strokeWidth={1.9} style={{ color: "var(--gold)" }} />
              <span>{label}</span>
            </motion.button>
          ))}
        </motion.div>

        {/* CTA + Enter hint */}
        <motion.div
          variants={item}
          style={{
            display: "flex",
            justifyContent: "center",
            flexDirection: "column",
            alignItems: "center",
            gap: "0.75rem",
          }}
        >
          <motion.button
            type="button"
            onClick={handleStart}
            whileHover={
              reduce
                ? undefined
                : { scale: 1.03, boxShadow: "0 16px 46px rgba(200, 169, 126, 0.38)" }
            }
            whileTap={reduce ? undefined : { scale: 0.98 }}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "1rem 2.35rem",
              borderRadius: 14,
              border: "1px solid rgba(255, 255, 255, 0.25)",
              background: "linear-gradient(125deg, #c8a97e 0%, #efd7b0 100%)",
              color: "#141210",
              fontFamily: "var(--font-sans)",
              fontSize: "0.94rem",
              fontWeight: 700,
              letterSpacing: "0.01em",
              cursor: "pointer",
              boxShadow:
                "0 10px 34px rgba(200, 169, 126, 0.26), inset 0 1px 0 rgba(255, 255, 255, 0.45)",
            }}
          >
            <span>Enter Platform</span>
            <ArrowRight size={17} strokeWidth={2.3} />
          </motion.button>

          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--n-888)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.66rem",
              letterSpacing: "0.04em",
            }}
          >
            <kbd>Enter</kbd>
            <span>untuk mulai</span>
          </div>
        </motion.div>

        {/* Stats OR Highlights */}
        <motion.div variants={item} style={{ marginTop: "2.75rem" }}>
          {total > 0 ? (
            <div
              className="pd-card"
              role="region"
              aria-label="Statistik sesi saat ini"
              aria-live="polite"
              style={{
                maxWidth: 620,
                margin: "0 auto",
                padding: "1.4rem 1.6rem",
                background: "var(--surface-glass-strong)",
                border: "1px solid var(--gold-border)",
                backdropFilter: "blur(18px)",
                WebkitBackdropFilter: "blur(18px)",
                opacity: justReset ? 0.6 : 1,
                transition: "opacity 0.4s ease",
              }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
                  gap: "1rem",
                  marginBottom: "1.15rem",
                }}
              >
                {/* Total */}
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      color: "var(--gold)",
                      fontFamily: "var(--font-mono)",
                      fontVariantNumeric: "tabular-nums",
                      fontSize: "clamp(1.4rem, 3vw, 1.9rem)",
                      fontWeight: 600,
                      lineHeight: 1.15,
                    }}
                  >
                    {Math.round(totalAnim)}
                  </div>
                  <div
                    style={{
                      color: "var(--n-999)",
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.7rem",
                      fontWeight: 500,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginTop: 4,
                    }}
                  >
                    Total Evaluated
                  </div>
                </div>

                {/* Strong */}
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      color: "var(--gold)",
                      fontFamily: "var(--font-mono)",
                      fontVariantNumeric: "tabular-nums",
                      fontSize: "clamp(1.4rem, 3vw, 1.9rem)",
                      fontWeight: 600,
                      lineHeight: 1.15,
                    }}
                  >
                    {Math.round(strongAnim)}
                  </div>
                  <div
                    style={{
                      color: "var(--n-999)",
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.7rem",
                      fontWeight: 500,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginTop: 4,
                    }}
                  >
                    Strong Hires
                  </div>
                </div>

                {/* Avg + trend */}
                <div style={{ textAlign: "center" }}>
                  <div
                    style={{
                      color: "var(--gold)",
                      fontFamily: "var(--font-mono)",
                      fontVariantNumeric: "tabular-nums",
                      fontSize: "clamp(1.4rem, 3vw, 1.9rem)",
                      fontWeight: 600,
                      lineHeight: 1.15,
                      display: "inline-flex",
                      alignItems: "baseline",
                      gap: 5,
                    }}
                  >
                    <span>{avgAnim.toFixed(2)}</span>
                    <TrendIcon
                      size={14}
                      strokeWidth={2.1}
                      style={{ color: trendColor }}
                      aria-label={`Tren: ${trendLabel}`}
                    />
                  </div>
                  <div
                    style={{
                      color: "var(--n-999)",
                      fontFamily: "var(--font-sans)",
                      fontSize: "0.7rem",
                      fontWeight: 500,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      marginTop: 4,
                    }}
                  >
                    Avg Score
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleReset}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "0.45rem 0.9rem",
                  borderRadius: 9,
                  border: confirmReset ? "1px solid var(--err-bd)" : "1px solid var(--warn-bd)",
                  background: confirmReset ? "var(--err-bg)" : "var(--warn-bg)",
                  color: confirmReset ? "var(--err-fg)" : "var(--warn-fg)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.74rem",
                  fontWeight: 600,
                  cursor: "pointer",
                  transition: "all 0.2s ease",
                }}
              >
                {confirmReset ? <AlertTriangle size={13} /> : <RotateCcw size={13} />}
                <span>
                  {confirmReset ? "Klik lagi untuk hapus data" : "Reset Session Data"}
                </span>
              </button>
            </div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: "0.85rem",
                maxWidth: 680,
                margin: "0 auto",
              }}
            >
              {HIGHLIGHTS.map(({ icon: Icon, title, desc }) => (
                <div
                  key={title}
                  className="pd-card"
                  style={{
                    textAlign: "left",
                    padding: "1rem 1.15rem",
                    background: "var(--surface-glass)",
                    border: "1px solid var(--border-subtle)",
                    backdropFilter: "blur(12px)",
                    WebkitBackdropFilter: "blur(12px)",
                  }}
                >
                  <Icon
                    size={17}
                    strokeWidth={1.8}
                    style={{ color: "var(--gold)", marginBottom: 8 }}
                  />
                  <div style={{ color: "var(--n-f0eae0)", fontSize: "0.86rem", fontWeight: 600 }}>
                    {title}
                  </div>
                  <div style={{ color: "var(--n-999)", fontSize: "0.76rem", marginTop: 2 }}>
                    {desc}
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Footer */}
        <motion.p
          variants={item}
          style={{
            marginTop: "2.5rem",
            marginBottom: 0,
            color: "var(--n-888)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            letterSpacing: "0.02em",
          }}
        >
          © {new Date().getFullYear()} Alfin Yudistira · HireIQ · Schmidt &amp; Hunter (2016) · McKinsey (2023)
        </motion.p>
      </motion.div>
    </section>
  );
}
