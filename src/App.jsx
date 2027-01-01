import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { Analytics, track } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, Keyboard, X } from "lucide-react";

import { Sidebar, Palette, Tools, Tilt, Boundary, useUndo } from "./enhance/ui.jsx";
import { Toast } from "./features/Toast.jsx";
import { Confetti } from "./features/Confetti.jsx";
import { Calculator } from "./features/Calculator.jsx";
import { FunnelChart } from "./features/FunnelChart.jsx";
import { SalaryBench } from "./features/SalaryBench.jsx";
import { Scorecard } from "./features/Scorecard.jsx";
import { DIMetrics } from "./features/DIMetrics.jsx";
import { Onboarding } from "./features/Onboarding.jsx";
import { QuestionBank } from "./features/QuestionBank.jsx";
import { ExecutiveBI } from "./features/ExecutiveBI.jsx";
import { Hero } from "./features/Hero.jsx";
import { RolePicker } from "./features/RolePicker.jsx";
import "./role.js";

const Jobs = React.lazy(() => import("./enhance/Jobs.jsx"));
const Pipeline = React.lazy(() => import("./enhance/Pipeline.jsx"));

/* ─────────────── CONSTANTS ─────────────── */
const INITIAL_STATS = { total: 0, strongHires: 0, avgScore: 0, scores: [] };
const TAB_SHORTCUTS = ["calculator", "funnel", "salary", "scorecard", "di", "onboarding", "questions", "bi"];
const VALID_TABS = ["jobs", "pipeline", "calculator", "funnel", "salary", "scorecard", "di", "onboarding", "questions", "bi"];
const TAB_TITLES = {
  jobs: "Lowongan",
  pipeline: "Talent Pipeline",
  calculator: "Fit Calculator",
  funnel: "Hiring Funnel",
  salary: "Salary Bench",
  scorecard: "Scorecard",
  di: "D&I Dashboard",
  onboarding: "Onboarding",
  questions: "Question Bank",
  bi: "Executive BI",
};

const SHORTCUT_HELP = [
  { keys: ["1", "–", "8"], desc: "Pindah tab utama" },
  { keys: ["Ctrl", "K"], desc: "Buka command menu" },
  { keys: ["Ctrl", "Z"], desc: "Undo perubahan stats" },
  { keys: ["Ctrl", "Shift", "Z"], desc: "Redo perubahan stats" },
  { keys: ["?"], desc: "Tampilkan bantuan ini" },
  { keys: ["ESC"], desc: "Kembali ke halaman utama" },
];

/* ─────────────── HELPERS ─────────────── */
const isEditable = (el) =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName));

function readTabFromHash() {
  try {
    const hash = window.location.hash.replace(/^#/, "");
    return VALID_TABS.includes(hash) ? hash : null;
  } catch {
    return null;
  }
}

function readTab() {
  const fromHash = readTabFromHash();
  if (fromHash) return fromHash;
  try {
    const stored = localStorage.getItem("pulse_tab");
    if (stored && VALID_TABS.includes(stored)) return stored;
  } catch {}
  return "calculator";
}

function readStats() {
  try {
    const raw = localStorage.getItem("pulse_stats");
    if (!raw) return INITIAL_STATS;
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.scores)) {
      return {
        total: Number(parsed.total) || 0,
        strongHires: Number(parsed.strongHires) || 0,
        avgScore: Number(parsed.avgScore) || 0,
        scores: parsed.scores.filter((n) => typeof n === "number" && Number.isFinite(n)),
      };
    }
  } catch {}
  return INITIAL_STATS;
}

/* ─────────────── SHORTCUTS HELP DIALOG ─────────────── */
function ShortcutsDialog({ open, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const dlg = ref.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    else if (!open && dlg.open) dlg.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="pd-pal"
      aria-label="Keyboard shortcuts"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current.close();
      }}
      style={{ width: "min(480px, 92vw)" }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 14,
          gap: 12,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Keyboard size={18} style={{ color: "var(--gold)" }} />
          <h3
            style={{
              margin: 0,
              fontFamily: "var(--font-display)",
              fontSize: "var(--fs-lg)",
              fontWeight: 600,
            }}
          >
            Keyboard Shortcuts
          </h3>
        </div>
        <button
          type="button"
          aria-label="Tutup"
          onClick={() => ref.current?.close()}
          style={{
            width: "auto",
            flex: "none",
            marginTop: 0,
            background: "transparent",
            border: 0,
            color: "var(--n-999)",
            cursor: "pointer",
            padding: 6,
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <X size={16} />
        </button>
      </div>

      <dl style={{ margin: 0, display: "grid", gap: 10 }}>
        {SHORTCUT_HELP.map(({ keys, desc }) => (
          <div
            key={desc}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 12,
              padding: "8px 0",
              borderBottom: "1px solid var(--border-subtle)",
            }}
          >
            <dt style={{ color: "var(--n-f0eae0)", fontSize: "var(--fs-sm)", fontWeight: 500 }}>
              {desc}
            </dt>
            <dd style={{ margin: 0, display: "inline-flex", gap: 4, alignItems: "center" }}>
              {keys.map((k, i) => (
                <React.Fragment key={i}>
                  {i > 0 && k !== "–" && (
                    <span style={{ color: "var(--n-666)", fontSize: 10 }}>+</span>
                  )}
                  {k === "–" ? (
                    <span style={{ color: "var(--n-666)" }}>–</span>
                  ) : (
                    <kbd>{k}</kbd>
                  )}
                </React.Fragment>
              ))}
            </dd>
          </div>
        ))}
      </dl>

      <p
        style={{
          margin: "14px 0 0",
          color: "var(--n-999)",
          fontSize: "var(--fs-xs)",
          textAlign: "center",
        }}
      >
        Shortcut tidak aktif saat fokus di input field
      </p>
    </dialog>
  );
}

/* ─────────────── MAIN APP ─────────────── */
export default function App() {
  const [showApp, setShowApp] = useState(() => readTabFromHash() !== null);
  const [activeTab, setActiveTab] = useState(readTab);
  const [toast, setToast] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [stats, setStats] = useState(readStats);
  const [roleVersion, setRoleVersion] = useState(0);
  const [helpOpen, setHelpOpen] = useState(false);

  const mainRef = useRef(null);
  const scrollPositions = useRef(new Map());
  const prevTabRef = useRef(activeTab);
  const isFirstTab = useRef(true);
  const reduceMotion = useReducedMotion();

  const history = useUndo(stats, setStats);

  const showToast = useCallback((message, color = "#C8A97E") => {
    setToast({ message, color });
  }, []);

  const fireConfetti = useCallback(() => {
    if (reduceMotion) return;
    setShowConfetti(true);
    setTimeout(() => setShowConfetti(false), 3000);
  }, [reduceMotion]);

  const recordEval = useCallback((score) => {
    setStats((prev) => {
      const newScores = [...prev.scores, score];
      const updated = {
        total: prev.total + 1,
        strongHires: prev.strongHires + (score >= 4 ? 1 : 0),
        avgScore: newScores.reduce((a, b) => a + b, 0) / newScores.length,
        scores: newScores,
      };
      try {
        localStorage.setItem("pulse_stats", JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  const resetStats = useCallback(() => {
    try {
      localStorage.setItem("pulse_stats", JSON.stringify(INITIAL_STATS));
    } catch {}
    setStats(INITIAL_STATS);
    showToast("Data history successfully reset!", "#74C476");
  }, [showToast]);

  const goHome = useCallback(() => {
    setShowApp(false);
    try {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    } catch {}
  }, []);

  /* ── Hash sync + title + analytics (tab changes) ── */
  useEffect(() => {
    if (!showApp) {
      document.title = "HireIQ — Hiring Intelligence Platform";
      return;
    }
    document.title = `${TAB_TITLES[activeTab] || "HireIQ"} — HireIQ`;

    try {
      const nextHash = `#${activeTab}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, "", nextHash);
      }
    } catch {}

    try {
      localStorage.setItem("pulse_tab", activeTab);
    } catch {}

    try {
      track("Tab Viewed", { tab: activeTab });
    } catch {}
  }, [activeTab, showApp]);

  /* ── Scroll restore per tab ── */
  useEffect(() => {
    if (!showApp) return;
    scrollPositions.current.set(prevTabRef.current, window.scrollY);
    prevTabRef.current = activeTab;

    const saved = scrollPositions.current.get(activeTab);
    window.scrollTo({ top: saved ?? 0, behavior: "instant" });
  }, [activeTab, showApp]);

  /* ── Focus management after tab change ── */
  useEffect(() => {
    if (isFirstTab.current) {
      isFirstTab.current = false;
      return;
    }
    mainRef.current?.focus({ preventScroll: true });
  }, [activeTab]);

  /* ── Global keyboard shortcuts ── */
  useEffect(() => {
    const handler = (e) => {
      if (isEditable(e.target)) return;
      if (e.ctrlKey || e.metaKey) return;

      if (e.key >= "1" && e.key <= "8") {
        setActiveTab(TAB_SHORTCUTS[parseInt(e.key, 10) - 1]);
        return;
      }
      if (e.key === "?") {
        e.preventDefault();
        setHelpOpen(true);
        return;
      }
      if (e.key === "Escape") {
        if (!document.querySelector("dialog[open]")) {
          goHome();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [goHome]);

  /* ── Hashchange (browser back/forward) ── */
  useEffect(() => {
    const onHash = () => {
      const tab = readTabFromHash();
      if (tab) {
        setActiveTab(tab);
        setShowApp(true);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  /* ── View registry ── */
  const views = useMemo(
    () => ({
      pipeline: Pipeline,
      jobs: Jobs,
      calculator: Calculator,
      funnel: FunnelChart,
      salary: SalaryBench,
      scorecard: Scorecard,
      di: DIMetrics,
      onboarding: Onboarding,
      questions: QuestionBank,
      bi: ExecutiveBI,
    }),
    []
  );

  const ActiveView = views[activeTab] || Calculator;
  const viewProps = useMemo(
    () => ({ showToast, fireConfetti, recordEval }),
    [showToast, fireConfetti, recordEval]
  );

  const viewTransition = reduceMotion
    ? { duration: 0 }
    : { duration: 0.24, ease: [0.22, 1, 0.36, 1] };

  /* ─────────────── HERO SCREEN ─────────────── */
  if (!showApp) {
    return (
      <>
        <Tilt>
          <Hero
  onStart={() => setShowApp(true)}
  onNavigate={(tab) => { setActiveTab(tab); setShowApp(true); }}
  stats={stats}
  onReset={resetStats}
/>

        </Tilt>
        <AnimatePresence>
          {toast && (
            <Toast message={toast.message} color={toast.color} onDone={() => setToast(null)} />
          )}
        </AnimatePresence>
        <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
        <Analytics />
        <SpeedInsights />
      </>
    );
  }

  /* ─────────────── APP SCREEN ─────────────── */
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--n-0d0d0d)",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <style>{`.print-header{display:none}@media print{.print-header{display:block}}`}</style>

      {/* Skip link for keyboard users */}
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          mainRef.current?.focus();
          mainRef.current?.scrollIntoView({ block: "start" });
        }}
        style={{
          position: "absolute",
          left: -9999,
          top: 8,
          zIndex: 100,
          padding: "8px 14px",
          background: "var(--gold)",
          color: "#141210",
          borderRadius: 10,
          fontWeight: 600,
          fontSize: "var(--fs-sm)",
          textDecoration: "none",
        }}
        onFocus={(e) => {
          e.currentTarget.style.left = "8px";
        }}
        onBlur={(e) => {
          e.currentTarget.style.left = "-9999px";
        }}
      >
        Lewati ke konten
      </a>

      {/* Glass Header */}
      <header
        style={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          background: "var(--surface-glass-strong)",
          backdropFilter: "blur(18px)",
          WebkitBackdropFilter: "blur(18px)",
          borderBottom: "1px solid var(--border-subtle)",
          padding: "0.85rem 1.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "0.85rem", minWidth: 0 }}>
          <div
            aria-hidden="true"
            style={{
              width: 36,
              height: 36,
              borderRadius: 11,
              border: "1px solid var(--gold-border)",
              background: "var(--gold-soft)",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
            }}
          >
            <svg viewBox="0 0 64 64" width="18" height="18" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M36 12L18 35h13l-3 17 18-23H33l3-17z" fill="var(--gold)" />
            </svg>
          </div>
          <div style={{ minWidth: 0 }}>
            <div
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                letterSpacing: "0.16em",
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              HireIQ
            </div>
            <div
              style={{
                color: "var(--n-f0eae0)",
                fontFamily: "var(--font-display)",
                fontSize: "1.1rem",
                fontWeight: 600,
                lineHeight: 1.2,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              Hiring Intelligence Platform
            </div>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Keyboard shortcuts"
            title="Keyboard shortcuts (?)"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              color: "var(--n-ccc)",
              padding: "0.45rem 0.7rem",
              fontFamily: "var(--font-sans)",
              fontSize: "0.8rem",
              cursor: "pointer",
            }}
          >
            <Keyboard size={14} strokeWidth={1.9} />
          </button>
          <button
            type="button"
            onClick={goHome}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 7,
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              color: "var(--n-ccc)",
              padding: "0.45rem 0.9rem",
              fontFamily: "var(--font-sans)",
              fontSize: "0.8rem",
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            <ArrowLeft size={14} strokeWidth={1.9} />
            <span>Home</span>
          </button>
        </div>
      </header>

      <Tools stats={stats} setStats={setStats} history={history} showToast={showToast} />

      <div className="pd-body">
        <Palette setActive={setActiveTab} />
        <Sidebar active={activeTab} setActive={setActiveTab} />

        <main
          ref={mainRef}
          id="main-content"
          tabIndex={-1}
          aria-label={`${TAB_TITLES[activeTab]} — HireIQ`}
          style={{
            flex: 1,
            padding: "2rem 1.75rem 4.5rem",
            overflowY: "auto",
            outline: "none",
          }}
        >
          {/* Print-only header */}
          <div className="print-header">
            <h1 style={{ margin: 0, fontSize: 22 }}>HireIQ — {TAB_TITLES[activeTab]}</h1>
            <p style={{ margin: "6px 0 18px", color: "var(--n-666)", fontSize: 12 }}>
              © {new Date().getFullYear()} Alfin Yudistira · HireIQ HR Technical Analysis
            </p>
          </div>

          <RolePicker showToast={showToast} onApply={() => setRoleVersion((v) => v + 1)} />

          <Boundary key={activeTab + roleVersion}>
            <React.Suspense
              fallback={
                <div
                  className="pd-skel"
                  role="status"
                  aria-live="polite"
                  aria-label={`Memuat ${TAB_TITLES[activeTab]}`}
                >
                  <span
                    style={{
                      position: "absolute",
                      width: 1,
                      height: 1,
                      overflow: "hidden",
                      clip: "rect(0 0 0 0)",
                    }}
                  >
                    Memuat konten...
                  </span>
                </div>
              }
            >
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab + roleVersion}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                  transition={viewTransition}
                >
                  <ActiveView {...viewProps} />
                </motion.div>
              </AnimatePresence>
            </React.Suspense>
          </Boundary>
        </main>
      </div>

      <footer
        style={{
          borderTop: "1px solid var(--border-subtle)",
          padding: "0.9rem 1.75rem",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexShrink: 0,
          flexWrap: "wrap",
          gap: "0.5rem",
          background: "var(--n-080808)",
        }}
      >
        <span style={{ color: "var(--n-888)", fontFamily: "var(--font-mono)", fontSize: "0.7rem" }}>
          © {new Date().getFullYear()} Alfin Yudistira · HireIQ Hiring Intelligence
        </span>
        <span style={{ color: "var(--n-666)", fontFamily: "var(--font-mono)", fontSize: "0.68rem" }}>
          Schmidt &amp; Hunter (2016) · Bertrand &amp; Mullainathan (2004) · McKinsey (2023)
        </span>
      </footer>

      <div
        className="no-print"
        style={{
          background: "var(--n-080808)",
          borderTop: "1px solid var(--border-subtle)",
          padding: "0.5rem 1.75rem",
          display: "flex",
          gap: "1.25rem",
          flexWrap: "wrap",
        }}
      >
        {[
          { key: "1–8", desc: "Switch tabs" },
          { key: "Ctrl+K", desc: "Command menu" },
          { key: "?", desc: "Help" },
          { key: "ESC", desc: "Go home" },
        ].map((s) => (
          <span
            key={s.key}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--n-888)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
            }}
          >
            <kbd>{s.key}</kbd>
            <span>{s.desc}</span>
          </span>
        ))}
      </div>

      <AnimatePresence>
        {toast && (
          <Toast message={toast.message} color={toast.color} onDone={() => setToast(null)} />
        )}
      </AnimatePresence>
      {showConfetti && <Confetti />}
      <ShortcutsDialog open={helpOpen} onClose={() => setHelpOpen(false)} />
      <Analytics />
      <SpeedInsights />
    </div>
  );
}
