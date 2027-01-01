import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Cell,
} from "recharts";
import {
  CheckCircle2, Lightbulb, Printer, TrendingUp, Clock,
  RotateCcw, Copy, Check, FileJson, Target, Zap,
  AlertTriangle, ArrowDown, Info, Sparkles, Calendar,
} from "lucide-react";

/* ─────────────── CONSTANTS ─────────────── */
const STORAGE_KEY = "pulse_funnel_data";

const STAGE_DEFS = [
  { id: "sourcing", label: "Sourcing", max: 40, benchmark: 10, factor: 0.45, min: 3 },
  { id: "screening", label: "Screening", max: 30, benchmark: 7, factor: 0.5, min: 2 },
  { id: "interview", label: "Interviewing", max: 40, benchmark: 10, factor: 0.9, min: 5 },
  { id: "offer", label: "Offer & Nego", max: 20, benchmark: 3, factor: 0.6, min: 2 },
];

const INITIAL = {
  sourcing: 15,
  screening: 10,
  interview: 15,
  offer: 5,
  hiresPerYear: 10,
};

const COST_PER_HIRE_SAVED = 800; // USD
const IDR_PER_HIRE_SAVED = 12_000_000; // Rp

/* ─────────────── HELPERS ─────────────── */
function readData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return INITIAL;
    const out = { ...INITIAL };
    STAGE_DEFS.forEach((s) => {
      const v = Number(parsed[s.id]);
      out[s.id] = Number.isFinite(v) ? Math.max(1, Math.min(s.max, v)) : INITIAL[s.id];
    });
    const h = Number(parsed.hiresPerYear);
    out.hiresPerYear = Number.isFinite(h)
      ? Math.max(1, Math.min(50, h))
      : INITIAL.hiresPerYear;
    return out;
  } catch {
    return INITIAL;
  }
}

function computeOptimal(val, def) {
  return Math.max(Math.round(val * def.factor), def.min);
}

function formatIDR(n) {
  return `Rp ${n.toLocaleString("id-ID")}`;
}

function formatUSD(n) {
  return `$${n.toLocaleString("en-US")}`;
}

/* ─────────────── ANIMATED NUMBER ─────────────── */
function AnimatedNumber({ value, duration = 500, prefix = "", suffix = "", size = "md", decimals = 0 }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const rafRef = useRef(null);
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
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(from + (to - from) * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration, reduce]);

  const sizes = {
    sm: "clamp(1.1rem, 2vw, 1.35rem)",
    md: "clamp(1.4rem, 2.5vw, 1.75rem)",
    lg: "clamp(2rem, 4vw, 2.8rem)",
  };

  return (
    <span
      style={{
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
        fontSize: sizes[size],
        fontWeight: 700,
        lineHeight: 1.05,
      }}
    >
      {prefix}
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
      {suffix}
    </span>
  );
}

/* ─────────────── SECTION HEADER ─────────────── */
function SectionHeader({ icon: Icon, children }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 7,
        color: "var(--gold)",
        fontFamily: "var(--font-mono)",
        fontSize: "0.7rem",
        letterSpacing: "0.1em",
        textTransform: "uppercase",
        marginBottom: "1rem",
        paddingBottom: "0.5rem",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      {Icon && <Icon size={14} strokeWidth={1.9} />}
      <span>{children}</span>
    </div>
  );
}

/* ─────────────── CUSTOM TOOLTIP ─────────────── */
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const curr = payload.find((p) => p.dataKey === "Current");
  const opt = payload.find((p) => p.dataKey === "Optimized");
  const delta = curr && opt ? curr.value - opt.value : 0;
  const pct = curr && curr.value > 0 ? Math.round((delta / curr.value) * 100) : 0;

  return (
    <div
      style={{
        background: "var(--surface-glass-strong)",
        border: "1px solid var(--gold-border)",
        borderRadius: 10,
        padding: "10px 14px",
        fontSize: "0.78rem",
        color: "var(--n-f0eae0)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        fontFamily: "var(--font-sans)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.4)",
      }}
    >
      <strong style={{ color: "var(--gold)", display: "block", marginBottom: 6 }}>
        {label}
      </strong>
      {curr && (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: "#6BAED6" }} />
          <span>Your timeline: {curr.value}d</span>
        </div>
      )}
      {opt && (
        <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 2 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: "#C8A97E" }} />
          <span>HireIQ target: {opt.value}d</span>
        </div>
      )}
      {delta > 0 && (
        <div
          style={{
            marginTop: 6,
            paddingTop: 6,
            borderTop: "1px solid var(--border-subtle)",
            color: "var(--ok-fg)",
            fontWeight: 600,
          }}
        >
          ↓ Save {delta}d ({pct}%)
        </div>
      )}
    </div>
  );
}

/* ─────────────── STAGE SLIDER ─────────────── */
function StageSlider({ def, value, optimal, onChange, isBottleneck }) {
  const isAboveBenchmark = value > def.benchmark;
  const barColor = isAboveBenchmark ? "var(--warn-fg)" : "var(--ok-fg)";
  const benchmarkPct = (def.benchmark / def.max) * 100;

  return (
    <div
      style={{
        background: "var(--surface-glass)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 12,
        padding: "0.9rem 1rem",
        transition: "border-color 0.25s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.45rem",
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
          <span style={{ color: "var(--n-f0eae0)", fontSize: "0.85rem", fontWeight: 500 }}>
            {def.label}
          </span>
          {isBottleneck && (
            <span
              className="pd-badge"
              data-tone="warn"
              data-dot="false"
              style={{ fontSize: "0.58rem", padding: "2px 6px" }}
            >
              Bottleneck
            </span>
          )}
        </div>
        <div style={{ display: "flex", alignItems: "baseline", gap: 6 }}>
          <span
            style={{
              color: barColor,
              fontFamily: "var(--font-mono)",
              fontSize: "0.85rem",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}d
          </span>
          {value > optimal && (
            <span
              style={{
                color: "var(--ok-fg)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                opacity: 0.85,
              }}
              title={`HireIQ target: ${optimal}d`}
            >
              → {optimal}d
            </span>
          )}
        </div>
      </div>

      <div style={{ position: "relative" }}>
        <input
          type="range"
          min="1"
          max={def.max}
          step="1"
          value={value}
          aria-label={def.label}
          aria-valuetext={`${value} days (benchmark ${def.benchmark} days)`}
          onChange={(e) => onChange(parseInt(e.target.value, 10))}
          style={{
            width: "100%",
            accentColor: barColor,
            cursor: "pointer",
            margin: 0,
            position: "relative",
            zIndex: 2,
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -2,
            left: `calc(${benchmarkPct}% - 1px)`,
            width: 2,
            height: 20,
            background: "var(--gold)",
            borderRadius: 1,
            opacity: 0.75,
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      </div>

      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 4,
          fontFamily: "var(--font-mono)",
          fontSize: "0.65rem",
          color: "var(--n-888)",
        }}
      >
        <span>Benchmark: {def.benchmark}d</span>
        <span style={{ color: isAboveBenchmark ? "var(--warn-fg)" : "var(--ok-fg)" }}>
          {isAboveBenchmark
            ? `+${value - def.benchmark}d over`
            : value === def.benchmark
              ? "✓ At benchmark"
              : `-${def.benchmark - value}d under`}
        </span>
      </div>
    </div>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function FunnelChart() {
  const reduce = useReducedMotion();
  const [data, setData] = useState(readData);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  /* Persist */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {}
  }, [data]);

  /* Cleanup */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  /* Derived */
  const derived = useMemo(() => {
    const stages = STAGE_DEFS.map((def) => {
      const current = data[def.id];
      const optimal = computeOptimal(current, def);
      const saved = current - optimal;
      const isBottleneck = current - def.benchmark >= 5;
      return {
        def,
        current,
        optimal,
        saved,
        savedPct: current > 0 ? Math.round((saved / current) * 100) : 0,
        isAbove: current > def.benchmark,
        isBottleneck,
      };
    });

    const currentTotal = stages.reduce((sum, s) => sum + s.current, 0);
    const optTotal = stages.reduce((sum, s) => sum + s.optimal, 0);
    const rawEfficiency =
      currentTotal > 0
        ? Math.round(((currentTotal - optTotal) / currentTotal) * 100)
        : 0;
    const efficiency = Math.max(0, rawEfficiency);
    const alreadyOptimal = currentTotal <= optTotal;

    const chartData = stages.map((s) => ({
      name: s.def.label,
      Current: s.current,
      Optimized: s.optimal,
      saved: s.saved,
    }));

    return {
      stages,
      currentTotal,
      optTotal,
      efficiency,
      alreadyOptimal,
      chartData,
      bottleneckStage: stages.find((s) => s.isBottleneck),
    };
  }, [data]);

  /* Handlers */
  const setStage = useCallback((id, value) => {
    setData((prev) => ({ ...prev, [id]: value }));
  }, []);

  const setHires = useCallback((value) => {
    setData((prev) => ({ ...prev, hiresPerYear: value }));
  }, []);

  const reset = useCallback(() => {
    setData(INITIAL);
  }, []);

  /* Savings calc */
  const savingsUSD = data.hiresPerYear * COST_PER_HIRE_SAVED;
  const savingsIDR = data.hiresPerYear * IDR_PER_HIRE_SAVED;

  /* Recommendations */
  const advice = useMemo(() => {
    const arr = [];
    derived.stages.forEach((s) => {
      if (!s.isAbove) return;
      const strategy = {
        sourcing:
          "Expand channels (APAC/MENA) and use automated resume parsing",
        screening:
          "Apply Blind Screening + non-compensatory rules — filter early",
        interview:
          "Standardize 3-round process with strict rubrics, prevent endless deliberation",
        offer:
          "Share transparent salary bands upfront to cut negotiation ping-pong",
      }[s.def.id];
      arr.push({
        id: s.def.id,
        label: s.def.label,
        current: s.current,
        target: s.optimal,
        saved: s.saved,
        text: strategy,
      });
    });
    return arr;
  }, [derived.stages]);

  /* Copy report */
  const copyReport = useCallback(async () => {
    const lines = [
      "HireIQ — Hiring Efficiency Report",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      "── Current Timeline ──",
      ...derived.stages.map(
        (s) =>
          `${s.def.label}: ${s.current}d → target ${s.optimal}d (save ${s.saved}d)`
      ),
      "",
      "── Summary ──",
      `Current total: ${derived.currentTotal} days`,
      `Optimized target: ${derived.optTotal} days`,
      `Efficiency gain: ${derived.alreadyOptimal ? "Already optimal" : derived.efficiency + "%"}`,
      "",
      "── Financial Impact ──",
      `Hires per year: ${data.hiresPerYear}`,
      `Projected savings: ${formatUSD(savingsUSD)} (${formatIDR(savingsIDR)})`,
      "",
      "── Recommendations ──",
      ...advice.map((a) => `- ${a.label}: ${a.text} (${a.current}d → ${a.target}d)`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  }, [derived, data.hiresPerYear, advice, savingsUSD, savingsIDR]);

  /* Export JSON */
  const exportJSON = useCallback(() => {
    const payload = {
      generated: new Date().toISOString(),
      input: data,
      derived: {
        stages: derived.stages.map((s) => ({
          id: s.def.id,
          current: s.current,
          optimal: s.optimal,
          saved: s.saved,
          savedPct: s.savedPct,
        })),
        currentTotal: derived.currentTotal,
        optTotal: derived.optTotal,
        efficiency: derived.efficiency,
        alreadyOptimal: derived.alreadyOptimal,
      },
      savings: {
        hiresPerYear: data.hiresPerYear,
        usd: savingsUSD,
        idr: savingsIDR,
      },
      recommendations: advice,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-funnel-analysis.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [data, derived, savingsUSD, savingsIDR, advice]);

  const iconBtn = { display: "inline-flex", alignItems: "center", gap: 7 };

  /* ─────────────── RENDER ─────────────── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 1040, margin: "0 auto" }}
    >
      {/* Header */}
      <div style={{ marginBottom: "1.75rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-start",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <p
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                marginBottom: "0.4rem",
                fontWeight: 600,
              }}
            >
              Module 02 — Process Optimization
            </p>
            <h2
              style={{
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.7rem, 4vw, 2.5rem)",
                color: "var(--n-f0eae0)",
                fontWeight: 600,
                letterSpacing: "-0.02em",
                margin: "0 0 0.4rem",
              }}
            >
              Hiring Efficiency Simulator
            </h2>
            <p
              style={{
                color: "var(--n-999)",
                lineHeight: 1.6,
                fontSize: "0.9rem",
                maxWidth: 700,
                margin: 0,
              }}
            >
              Input your current recruitment timeline to simulate how structured
              rubrics and blind screening compress your time-to-hire.
            </p>
          </div>

          <button
            type="button"
            onClick={reset}
            style={{
              ...iconBtn,
              padding: "7px 12px",
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: "var(--surface-glass)",
              color: "var(--n-ccc)",
              fontSize: "0.78rem",
              fontWeight: 500,
              cursor: "pointer",
            }}
            title="Reset ke nilai default"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Main Grid: Sliders + Chart */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1.25rem",
          marginBottom: "1.25rem",
        }}
      >
        {/* Sliders */}
        <div
          className="pd-card"
          style={{ flex: "1 1 320px", display: "flex", flexDirection: "column" }}
        >
          <SectionHeader icon={Clock}>Your Current Timeline</SectionHeader>
          <div style={{ display: "grid", gap: "0.85rem", flex: 1 }}>
            {derived.stages.map((s) => (
              <StageSlider
                key={s.def.id}
                def={s.def}
                value={s.current}
                optimal={s.optimal}
                onChange={(v) => setStage(s.def.id, v)}
                isBottleneck={s.isBottleneck}
              />
            ))}
          </div>

          <div
            style={{
              marginTop: "1.25rem",
              paddingTop: "1rem",
              borderTop: "1px solid var(--border-subtle)",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "baseline",
            }}
          >
            <span
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
                textTransform: "uppercase",
              }}
            >
              Current Total
            </span>
            <span
              style={{
                color: "var(--n-f0eae0)",
                fontFamily: "var(--font-mono)",
                fontSize: "1.75rem",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {derived.currentTotal}{" "}
              <span
                style={{ fontSize: "0.85rem", fontWeight: 500, color: "var(--n-999)" }}
              >
                days
              </span>
            </span>
          </div>
        </div>

        {/* Chart */}
        <div
          className="pd-card"
          style={{
            flex: "1 1 460px",
            height: 400,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.75rem",
            }}
          >
            <div
              style={{
                color: "var(--n-f0eae0)",
                fontSize: "0.85rem",
                fontWeight: 600,
              }}
            >
              Current vs HireIQ Target (Days)
            </div>
            {derived.bottleneckStage && (
              <span
                className="pd-badge"
                data-tone="warn"
                data-dot="false"
                style={{ fontSize: "0.62rem" }}
              >
                <AlertTriangle size={11} />
                Bottleneck: {derived.bottleneckStage.def.label}
              </span>
            )}
          </div>
          <div style={{ flex: 1, minHeight: 0 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={derived.chartData}
                margin={{ top: 10, right: 10, left: -16, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle)"
                  vertical={false}
                />
                <XAxis
                  dataKey="name"
                  tick={{
                    fill: "var(--n-999)",
                    fontSize: 11,
                    fontFamily: "var(--font-mono)",
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{
                    fill: "var(--n-888)",
                    fontSize: 11,
                    fontFamily: "var(--font-mono)",
                  }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<CustomTooltip />} />
                <Legend wrapperStyle={{ fontSize: "0.78rem", paddingTop: 8 }} />
                <Bar
                  dataKey="Current"
                  name="Your Timeline"
                  fill="#6BAED6"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="Optimized"
                  name="HireIQ Model"
                  fill="#C8A97E"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recommendations + KPI */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: "1.25rem",
          marginBottom: "1.25rem",
        }}
      >
        {/* Recommendations */}
        <div className="pd-card">
          <SectionHeader icon={Sparkles}>Strategic Recommendations</SectionHeader>
          {advice.length === 0 ? (
            <div
              style={{
                display: "flex",
                gap: 10,
                alignItems: "center",
                color: "var(--ok-fg)",
                fontSize: "0.88rem",
                padding: "0.5rem 0",
              }}
            >
              <CheckCircle2 size={18} />
              <span>
                Your process is already highly optimized! Maintain current standards.
              </span>
            </div>
          ) : (
            <ul
              style={{
                paddingLeft: "1.2rem",
                margin: 0,
                display: "grid",
                gap: "0.75rem",
                color: "var(--n-aaa)",
                fontSize: "0.86rem",
                lineHeight: 1.65,
              }}
            >
              {advice.map((a, i) => (
                <motion.li
                  key={a.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: 0.05 * i }}
                >
                  <strong style={{ color: "var(--gold)" }}>
                    {a.label} ({a.current}d → {a.target}d):
                  </strong>{" "}
                  {a.text}.
                </motion.li>
              ))}
            </ul>
          )}
        </div>

        {/* KPI cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "1rem",
          }}
        >
          <div
            className="pd-card"
            style={{
              borderColor: "var(--gold-border)",
              background: "var(--gold-soft)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <Clock
              size={18}
              style={{ color: "var(--gold)", margin: "0 auto 0.45rem" }}
            />
            <div
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Optimized Target
            </div>
            <div
              style={{
                color: "var(--gold)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              <AnimatedNumber value={derived.optTotal} suffix="d" size="md" />
            </div>
          </div>

          <div
            className="pd-card"
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
            }}
          >
            <TrendingUp
              size={18}
              style={{ color: "var(--ok-fg)", margin: "0 auto 0.45rem" }}
            />
            <div
              style={{
                color: "var(--ok-fg)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Efficiency Gain
            </div>
            <div
              style={{
                color: "var(--ok-fg)",
                marginTop: 6,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {derived.alreadyOptimal ? (
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontSize: "clamp(1.4rem, 2.5vw, 1.75rem)",
                    fontWeight: 700,
                  }}
                >
                  Optimal
                </span>
              ) : (
                <AnimatedNumber
                  value={derived.efficiency}
                  suffix="%"
                  size="md"
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Financial Impact Simulator */}
      <div
        className="pd-card"
        style={{ borderColor: "var(--gold-border)", textAlign: "center" }}
      >
        <SectionHeader icon={Target}>Financial Impact Simulator</SectionHeader>

        <div style={{ maxWidth: 420, margin: "0 auto" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginBottom: "0.45rem",
            }}
          >
            <span style={{ color: "var(--n-f0eae0)", fontSize: "0.86rem" }}>
              How many hires per year?
            </span>
            <span
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {data.hiresPerYear} Hires
            </span>
          </div>
          <input
            type="range"
            min="1"
            max="50"
            step="1"
            aria-label="Hires per year"
            value={data.hiresPerYear}
            onChange={(e) => setHires(parseInt(e.target.value, 10))}
            style={{ width: "100%", accentColor: "var(--gold)", cursor: "pointer" }}
          />
        </div>

        <div style={{ marginTop: "1.4rem" }}>
          <div
            style={{
              color: "var(--n-999)",
              fontSize: "0.72rem",
              fontFamily: "var(--font-mono)",
              textTransform: "uppercase",
              letterSpacing: "0.08em",
            }}
          >
            Projected Annual Savings
          </div>
          <div
            style={{
              color: "var(--n-f0eae0)",
              marginTop: 8,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            <AnimatedNumber
              value={savingsUSD}
              prefix="$"
              size="lg"
            />
          </div>
          <div
            style={{
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.95rem",
              marginTop: 6,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            (~{formatIDR(savingsIDR)})
          </div>
        </div>

        {/* Breakdown per-hire */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 8,
            maxWidth: 500,
            margin: "1.25rem auto 0",
          }}
        >
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div
              style={{
                fontSize: "0.65rem",
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Per Hire
            </div>
            <div
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                marginTop: 2,
              }}
            >
              ${COST_PER_HIRE_SAVED}
            </div>
          </div>
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
            }}
          >
            <div
              style={{
                fontSize: "0.65rem",
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Hires/Yr
            </div>
            <div
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--n-f0eae0)",
                fontFamily: "var(--font-mono)",
                marginTop: 2,
              }}
            >
              {data.hiresPerYear}
            </div>
          </div>
          <div
            style={{
              padding: "10px 12px",
              borderRadius: 10,
              background: "var(--gold-soft)",
              border: "1px solid var(--gold-border)",
            }}
          >
            <div
              style={{
                fontSize: "0.65rem",
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                textTransform: "uppercase",
                letterSpacing: "0.06em",
              }}
            >
              Total/Yr
            </div>
            <div
              style={{
                fontSize: "1rem",
                fontWeight: 700,
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                marginTop: 2,
              }}
            >
              {formatUSD(savingsUSD)}
            </div>
          </div>
        </div>

        <p
          style={{
            color: "var(--n-999)",
            fontSize: "0.82rem",
            maxWidth: 620,
            lineHeight: 1.65,
            margin: "1.2rem auto 1.4rem",
            display: "flex",
            gap: 8,
            alignItems: "flex-start",
            textAlign: "left",
          }}
        >
          <Lightbulb
            size={16}
            style={{ color: "var(--gold)", marginTop: 3, flexShrink: 0 }}
          />
          <span>
            <strong>How is this calculated?</strong> By compressing hiring toward 30
            days and filtering unqualified applicants early, the HireIQ framework
            reduces average cost-per-hire from $3,200 to $2,400 (saving $800/hire).
          </span>
        </p>

        {/* Export actions */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 8,
            maxWidth: 620,
            margin: "0 auto",
          }}
        >
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              ...iconBtn,
              justifyContent: "center",
              background: "linear-gradient(125deg, #c8a97e, #ebd2aa)",
              border: "none",
              color: "#141210",
              padding: "0.85rem 1.5rem",
              borderRadius: 12,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              fontSize: "0.86rem",
              fontWeight: 700,
            }}
          >
            <Printer size={16} />
            <span>Print / PDF</span>
          </button>

          <button
            type="button"
            onClick={copyReport}
            style={{
              ...iconBtn,
              justifyContent: "center",
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
              color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
              padding: "0.85rem 1.5rem",
              borderRadius: 12,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              fontSize: "0.86rem",
              fontWeight: 600,
            }}
          >
            {copied ? <Check size={16} /> : <Copy size={16} />}
            <span>{copied ? "Tersalin" : "Salin Laporan"}</span>
          </button>

          <button
            type="button"
            onClick={exportJSON}
            style={{
              ...iconBtn,
              justifyContent: "center",
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
              color: "var(--n-ccc)",
              padding: "0.85rem 1.5rem",
              borderRadius: 12,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              fontSize: "0.86rem",
              fontWeight: 600,
            }}
          >
            <FileJson size={16} />
            <span>Export JSON</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
}
