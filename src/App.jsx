import React from "react";
import { Sidebar, Palette, Tools, Tilt, Boundary, useUndo } from "./enhance/ui.jsx";
import { useState, useEffect } from "react";
import { Analytics } from "@vercel/analytics/react";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { AnimatePresence } from "framer-motion";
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

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function App() {
  const [showApp, setShowApp] = useState(false);
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem("pulse_tab") || "calculator");
  const [toast, setToast] = useState(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [stats, setStats] = useState(() => JSON.parse(localStorage.getItem("pulse_stats") || '{"total":0,"strongHires":0,"avgScore":0,"scores":[]}'));

  const [roleVersion, setRoleVersion] = useState(0);
  const history = useUndo(stats, setStats);
  const showToast = (message, color = "#C8A97E") => setToast({ message, color });
  const fireConfetti = () => { setShowConfetti(true); setTimeout(() => setShowConfetti(false), 3000); };

  const recordEval = (score, label) => {
    setStats(prev => {
      const newScores = [...prev.scores, score];
      const updated = { total: prev.total + 1, strongHires: prev.strongHires + (score >= 4 ? 1 : 0), avgScore: (newScores.reduce((a,b) => a+b, 0) / newScores.length), scores: newScores };
      localStorage.setItem("pulse_stats", JSON.stringify(updated));
      return updated;
    });
  };

  const resetStats = () => {
    const initialStats = {total:0, strongHires:0, avgScore:0, scores:[]};
    localStorage.setItem("pulse_stats", JSON.stringify(initialStats));
    setStats(initialStats);
    showToast?.("Data history successfully reset!", "#74C476");
  };

  
  useEffect(() => { localStorage.setItem("pulse_tab", activeTab); }, [activeTab]);

  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT" || e.ctrlKey || e.metaKey) return;
      const tabIds = ["calculator","funnel","salary","scorecard","di","onboarding","questions","bi"];
      if (e.key >= "1" && e.key <= "8") setActiveTab(tabIds[parseInt(e.key) - 1]);
      if (e.key === "Escape") setShowApp(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const views = { pipeline: Pipeline, jobs: Jobs, calculator: Calculator, funnel: FunnelChart, salary: SalaryBench, scorecard: Scorecard, di: DIMetrics, onboarding: Onboarding, questions: QuestionBank, bi: ExecutiveBI };
const ActiveView = views[activeTab];
const viewProps = { showToast, fireConfetti, recordEval };

    if (!showApp) return <Tilt><Hero onStart={() => setShowApp(true)} stats={stats} onReset={resetStats} /></Tilt>;

  return (
    <div style={{ minHeight: "100vh", background: "var(--n-0d0d0d)", display: "flex", flexDirection: "column" }}>
      {/* Header */}
      <div style={{ background: "var(--n-0d0d0d)", borderBottom: "1px solid var(--n-1a1a1a)", padding: "1rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0 }}>
        <div>
          <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase" }}>HireIQ</div>
          <div style={{ color: "var(--n-f0eae0)", fontFamily: "'Playfair Display', serif", fontSize: "1.1rem", fontWeight: 700, marginTop: "0.1rem" }}>Hiring Intelligence Platform</div>
        </div>
        <button onClick={() => setShowApp(false)} style={{ background: "transparent", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--n-555)", padding: "0.4rem 0.8rem", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", cursor: "pointer" }}>← Home</button>
      </div>

      <Tools stats={stats} setStats={setStats} history={history} showToast={showToast} />
      <div className="pd-body">
      <Palette setActive={setActiveTab} />
      <Sidebar active={activeTab} setActive={setActiveTab} />

      <main style={{ flex: 1, padding: "2.5rem 2rem", overflowY: "auto" }}>
  <RolePicker showToast={showToast} onApply={() => setRoleVersion(v => v + 1)} />
<Boundary key={activeTab + roleVersion}><React.Suspense fallback={<div className="pd-skel" role="status" aria-label="Memuat" />}><ActiveView {...viewProps} /></React.Suspense></Boundary>
</main>
      </div>

      <footer style={{ borderTop: "1px solid var(--n-1a1a1a)", padding: "0.75rem 2rem", display: "flex", justifyContent: "space-between", alignItems: "center", flexShrink: 0, flexWrap: "wrap", gap: "0.5rem" }}>
        <span style={{ color: "var(--n-333)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>© 2025 Alfin Yudistira · HireIQ HR Technical Analysis</span>
        <span style={{ color: "var(--n-252525)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>Schmidt & Hunter (2016) · Bertrand & Mullainathan (2004) · McKinsey (2023)</span>
      </footer>

      <div style={{ background: "var(--n-080808)", borderTop: "1px solid var(--n-141414)", padding: "0.4rem 2rem", display: "flex", gap: "1.5rem", flexWrap: "wrap" }}>
        {[
          { key: "1-7", desc: "Switch tabs" },
          { key: "P", desc: "Print/Export" },
          { key: "R", desc: "Reset form" },
          { key: "ESC", desc: "Go home" },
        ].map(s => (
          <span key={s.key} style={{ color: "var(--n-333)", fontFamily: "'DM Mono', monospace", fontSize: "0.6rem" }}>
            <span style={{ background: "var(--n-1a1a1a)", border: "1px solid var(--n-2a2a2a)", borderRadius: 3, padding: "0.1rem 0.4rem", color: "var(--n-555)", marginRight: "0.4rem" }}>{s.key}</span>
            {s.desc}
          </span>
        ))}
      </div>

<style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Mono:wght@400;700&display=swap');
        * { box-sizing: border-box; }
        body { margin: 0; background: var(--n-0d0d0d); }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-track { background: var(--n-111); }
        ::-webkit-scrollbar-thumb { background: var(--n-2a2a2a); border-radius: 2px; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 8px #C8A97E44; }
          50% { box-shadow: 0 0 24px #C8A97E99, 0 0 48px #C8A97E33; }
        }
        @keyframes typing {
          from { width: 0; }
          to { width: 100%; }
        }
        button:hover { opacity: 0.85; }
        @media (max-width: 600px) {
          main { padding: 1.25rem 1rem !important; }
          nav { padding: 0 0.5rem !important; }
          nav button { padding: 0.85rem 0.75rem !important; font-size: 0.62rem !important; }
          h2 { font-size: 1.6rem !important; }
        }
        input:focus, textarea:focus, select:focus { outline: 1px solid #C8A97E44; }

        @media print {
          nav, footer, .no-print, input[type="range"] { display: none !important; }
          body, #root { background: var(--n-fff) !important; color: #000 !important; }
          * { font-family: Georgia, serif !important; color: #000 !important; border-color: var(--n-ccc) !important; background: var(--n-fff) !important; }
          main { padding: 0 !important; }
          .print-header { display: block !important; }
        }

        .print-header { display: none; }
      `}</style>
      <AnimatePresence>
  {toast && <Toast message={toast.message} color={toast.color} onDone={() => setToast(null)} />}
</AnimatePresence>
{showConfetti && <Confetti />}
            <Analytics />
      <SpeedInsights />
    </div>
  );
}
