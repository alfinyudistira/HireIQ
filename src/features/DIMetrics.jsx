import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2, AlertTriangle, TrendingUp, ShieldAlert,
  Printer, FlaskConical, Briefcase, RotateCcw, Sparkles,
  Download, FileJson, Copy, Check, Users, Globe, GraduationCap,
  Eye, Target, Info,
} from "lucide-react";

/* ─────────────── CONSTANTS ─────────────── */
const DEFAULT_METRICS = {
  gender: 43,
  bootcamp: 28,
  apac: 38,
  mena: 15,
  blind: 100,
};

const METRIC_DEFS = [
  {
    id: "gender",
    label: "Gender Diversity (Female %)",
    shortLabel: "Gender",
    target: 40,
    max: 100,
    icon: Users,
    hint: "Target: 40% female representation",
  },
  {
    id: "bootcamp",
    label: "Bootcamp / Alt-Education Hires",
    shortLabel: "Bootcamp",
    target: 20,
    max: 100,
    icon: GraduationCap,
    hint: "Target: 20% hires from non-traditional paths",
  },
  {
    id: "apac",
    label: "Geographic — APAC",
    shortLabel: "APAC",
    target: 30,
    max: 100,
    icon: Globe,
    hint: "Target: 30% from APAC region",
  },
  {
    id: "mena",
    label: "Geographic — MENA",
    shortLabel: "MENA",
    target: 20,
    max: 100,
    icon: Globe,
    hint: "Target: 20% from MENA region",
  },
  {
    id: "blind",
    label: "Blind Screening Adoption",
    shortLabel: "Blind Screening",
    target: 100,
    max: 100,
    icon: Eye,
    hint: "Target: 100% blind resume review",
  },
];

const STORAGE_KEY = "pulse_di_metrics";

/* ─────────────── HELPERS ─────────────── */
function readMetrics() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_METRICS;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_METRICS;
    return METRIC_DEFS.reduce(
      (acc, m) => {
        const v = Number(parsed[m.id]);
        acc[m.id] = Number.isFinite(v)
          ? Math.max(0, Math.min(m.max, v))
          : DEFAULT_METRICS[m.id];
        return acc;
      },
      { ...DEFAULT_METRICS }
    );
  } catch {
    return DEFAULT_METRICS;
  }
}

function scoreToTone(avgScore) {
  if (avgScore < 0.6) return "danger";
  if (avgScore < 0.85) return "warn";
  return "success";
}

function scoreToRisk(avgScore) {
  if (avgScore < 0.6) return "HIGH RISK";
  if (avgScore < 0.85) return "MODERATE";
  return "LOW RISK";
}

function scoreToColor(avgScore) {
  if (avgScore < 0.6) return "var(--err-fg)";
  if (avgScore < 0.85) return "var(--warn-fg)";
  return "var(--ok-fg)";
}

/* ─────────────── ANIMATED NUMBER ─────────────── */
function AnimatedNumber({ value, duration = 550, suffix = "%", size = "lg" }) {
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
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration, reduce]);

  const sizes = {
    md: "clamp(2rem, 4vw, 2.75rem)",
    lg: "clamp(2.75rem, 6vw, 4rem)",
  };

  return (
    <span
      style={{
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
        fontSize: sizes[size] || sizes.lg,
        fontWeight: 700,
        lineHeight: 1,
      }}
    >
      +{display}
      <span style={{ fontSize: "0.5em", fontWeight: 500, marginLeft: 2 }}>{suffix}</span>
    </span>
  );
}

/* ─────────────── SLIDER COMPONENT ─────────────── */
function MetricSlider({ def, value, onChange, reduced }) {
  const { icon: Icon, target, max, label, hint } = def;
  const isMet = value >= target;
  const barColor = isMet ? "var(--ok-fg)" : "var(--warn-fg)";
  const pct = (value / max) * 100;
  const targetPct = (target / max) * 100;
  const gapPts = Math.max(0, target - value);

  return (
    <div
      style={{
        background: "var(--surface-glass)",
        border: "1px solid var(--border-subtle)",
        borderRadius: 12,
        padding: "1rem 1.15rem",
        transition: "border-color 0.25s ease",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: "0.6rem",
          flexWrap: "wrap",
          gap: 8,
        }}
      >
        <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
          <Icon size={14} strokeWidth={1.9} style={{ color: barColor }} />
          <span style={{ color: "var(--n-f0eae0)", fontSize: "0.86rem", fontWeight: 500 }}>
            {label}
          </span>
        </div>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <span
            className="pd-badge"
            data-dot="false"
            data-tone={isMet ? "success" : "warn"}
            style={{ fontSize: "0.68rem" }}
          >
            {isMet ? "✓ " : ""}
            Target {target}%
          </span>
          <span
            style={{
              color: barColor,
              fontFamily: "var(--font-mono)",
              fontSize: "0.88rem",
              fontWeight: 700,
              minWidth: 44,
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {value}%
          </span>
        </div>
      </div>

      {/* Custom track with target marker */}
      <div style={{ position: "relative", paddingTop: 4 }}>
        <input
          type="range"
          min="0"
          max={max}
          step="1"
          value={value}
          aria-label={label}
          aria-valuetext={`${value}% (target ${target}%)`}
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

        {/* Target tick mark */}
        <div
          aria-hidden="true"
          style={{
            position: "absolute",
            top: -2,
            left: `calc(${targetPct}% - 1px)`,
            width: 2,
            height: 22,
            background: "var(--gold)",
            borderRadius: 1,
            opacity: 0.75,
            pointerEvents: "none",
            zIndex: 1,
          }}
        />
      </div>

      {/* Progress readout */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginTop: "0.4rem",
          fontSize: "0.72rem",
          color: "var(--n-999)",
          fontFamily: "var(--font-mono)",
        }}
      >
        <span>{hint}</span>
        {gapPts > 0 && (
          <span style={{ color: "var(--warn-fg)", fontWeight: 600 }}>
            Gap: {gapPts} pts
          </span>
        )}
        {gapPts === 0 && (
          <span style={{ color: "var(--ok-fg)", fontWeight: 600 }}>
            ✓ Target met
          </span>
        )}
      </div>
    </div>
  );
}

/* ─────────────── INSIGHT ROW ─────────────── */
function InsightRow({ icon: Icon, tone, title, children }) {
  const colorMap = {
    warn: "var(--warn-fg)",
    danger: "var(--err-fg)",
    success: "var(--ok-fg)",
    info: "var(--info-fg)",
    gold: "var(--gold)",
  };
  const color = colorMap[tone] || "var(--n-aaa)";
  return (
    <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
      <Icon
        size={16}
        color={color}
        strokeWidth={1.9}
        style={{ marginTop: 3, flexShrink: 0 }}
      />
      <span>
        <strong style={{ color }}>{title}:</strong> {children}
      </span>
    </div>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function DIMetrics() {
  const reduce = useReducedMotion();
  const [metrics, setMetrics] = useState(readMetrics);
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  /* Persist to localStorage */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(metrics));
    } catch {}
  }, [metrics]);

  /* Cleanup timer */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  /* Derived score */
  const { avgScore, profitBoost, riskLevel, riskTone, riskColor, hasGap } =
    useMemo(() => {
      const getScore = (val, target) => Math.min(val / target, 1);
      const avg =
        (getScore(metrics.gender, 40) +
          getScore(metrics.bootcamp, 20) +
          getScore(metrics.apac, 30) +
          getScore(metrics.mena, 20) +
          getScore(metrics.blind, 100)) /
        5;
      return {
        avgScore: avg,
        profitBoost: Math.round(avg * 33),
        riskLevel: scoreToRisk(avg),
        riskTone: scoreToTone(avg),
        riskColor: scoreToColor(avg),
        hasGap: METRIC_DEFS.some((m) => metrics[m.id] < m.target),
      };
    }, [metrics]);

  /* Update single metric */
  const setMetric = useCallback((id, value) => {
    setMetrics((prev) => ({ ...prev, [id]: value }));
  }, []);

  /* Reset to defaults */
  const reset = useCallback(() => {
    setMetrics(DEFAULT_METRICS);
  }, []);

  /* Copy insight report as text */
  const copyReport = useCallback(async () => {
    const lines = [
      "HireIQ — D&I Impact Report",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      "── Current Metrics ──",
      ...METRIC_DEFS.map(
        (m) =>
          `${m.label}: ${metrics[m.id]}% (target ${m.target}%${
            metrics[m.id] >= m.target ? " ✓" : ""
          })`
      ),
      "",
      "── Projected Impact ──",
      `Profitability boost: +${profitBoost}%`,
      `Innovation risk: ${riskLevel}`,
      "",
      "── Research ──",
      "McKinsey (2023): +33% profitability with diverse executive teams",
      "Bertrand & Mullainathan (2004): 50% callback bias on identical resumes",
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked */
    }
  }, [metrics, profitBoost, riskLevel]);

  /* Export JSON */
  const exportJSON = useCallback(() => {
    const payload = {
      generated: new Date().toISOString(),
      metrics,
      derived: {
        avgScore,
        profitBoost,
        riskLevel,
        hasGap,
      },
      targets: Object.fromEntries(METRIC_DEFS.map((m) => [m.id, m.target])),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-di-impact.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [metrics, avgScore, profitBoost, riskLevel, hasGap]);

  /* Style shortcuts */
  const iconBtn = {
    display: "inline-flex",
    alignItems: "center",
    gap: 7,
  };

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
              Module 05 — Diversity &amp; Inclusion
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
              D&amp;I Business Impact Simulator
            </h2>
            <p
              style={{
                color: "var(--n-999)",
                lineHeight: 1.6,
                fontSize: "0.9rem",
                maxWidth: 720,
                margin: 0,
              }}
            >
              Adjust your company's current D&amp;I metrics to see how reaching target
              benchmarks impacts projected profitability and innovation risk.
            </p>
          </div>

          <div style={{ display: "flex", gap: 8 }}>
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
      </div>

      {/* Main Content Grid */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1.25rem",
          marginBottom: "1.5rem",
          alignItems: "stretch",
        }}
      >
        {/* Left: Sliders */}
        <div
          className="pd-card"
          style={{ flex: "1 1 460px", display: "grid", gap: "1rem" }}
        >
          <div
            style={{
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              paddingBottom: "0.5rem",
              borderBottom: "1px solid var(--border-subtle)",
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <Sparkles size={13} />
            <span>Adjust Company Metrics</span>
          </div>
          {METRIC_DEFS.map((def) => (
            <MetricSlider
              key={def.id}
              def={def}
              value={metrics[def.id]}
              onChange={(v) => setMetric(def.id, v)}
              reduced={reduce}
            />
          ))}
        </div>

        {/* Right: Impact Cards */}
        <div
          style={{
            flex: "1 1 320px",
            display: "flex",
            flexDirection: "column",
            gap: "1.25rem",
          }}
        >
          {/* Profitability Boost */}
          <div
            className="pd-card"
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
              position: "relative",
              overflow: "hidden",
              borderColor:
                profitBoost >= 30 ? "var(--gold)" : "var(--border-subtle)",
            }}
          >
            {profitBoost >= 30 && (
              <div
                aria-hidden="true"
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background:
                    "linear-gradient(90deg, var(--gold), var(--gold-bright))",
                }}
              />
            )}
            <TrendingUp
              size={22}
              style={{ color: "var(--gold)", margin: "0 auto 0.65rem" }}
            />
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: "0.45rem",
              }}
            >
              Projected Profitability Boost
            </div>
            <div
              style={{
                color:
                  profitBoost >= 30 ? "var(--gold)" : "var(--n-f0eae0)",
              }}
            >
              <AnimatedNumber value={profitBoost} />
            </div>
            <div
              style={{
                color: "var(--n-888)",
                fontSize: "0.78rem",
                marginTop: "0.55rem",
              }}
            >
              Based on McKinsey diversity research
            </div>
          </div>

          {/* Risk Card */}
          <div
            className="pd-card"
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              textAlign: "center",
              borderColor: `${riskColor}44`,
              transition: "border-color 0.35s ease",
            }}
          >
            <ShieldAlert
              size={22}
              style={{ color: riskColor, margin: "0 auto 0.65rem" }}
            />
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                textTransform: "uppercase",
                letterSpacing: "0.1em",
                marginBottom: "0.5rem",
              }}
            >
              Echo-Chamber &amp; Innovation Risk
            </div>
            <div>
              <span
                className="pd-badge"
                data-tone={riskTone}
                style={{ fontSize: "0.82rem", padding: "0.4rem 1rem" }}
              >
                {riskLevel}
              </span>
            </div>
            <p
              style={{
                color: "var(--n-999)",
                fontSize: "0.82rem",
                margin: "0.75rem 0 0",
              }}
            >
              {riskLevel === "HIGH RISK"
                ? "Homogeneous teams miss market blind spots."
                : riskLevel === "MODERATE"
                  ? "Good foundation, but lacks global perspective."
                  : "Highly resilient and innovative workforce."}
            </p>
          </div>
        </div>
      </div>

      {/* Gap Analysis */}
      <div className="pd-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "1rem",
            paddingBottom: "0.5rem",
            borderBottom: "1px solid var(--border-subtle)",
            flexWrap: "wrap",
            gap: 8,
          }}
        >
          <div
            style={{
              ...iconBtn,
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            <Info size={14} />
            <span>Executive D&amp;I Gap Analysis</span>
          </div>
          <button
            type="button"
            onClick={copyReport}
            style={{
              ...iconBtn,
              padding: "5px 10px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--surface-glass)",
              color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
              fontSize: "0.72rem",
              cursor: "pointer",
            }}
            title="Salin laporan sebagai teks"
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? "Tersalin" : "Salin"}</span>
          </button>
        </div>

        <div
          style={{
            display: "grid",
            gap: "0.85rem",
            fontSize: "0.86rem",
            color: "var(--n-aaa)",
            lineHeight: 1.65,
          }}
        >
          {metrics.blind < 100 && (
            <InsightRow
              icon={AlertTriangle}
              tone="warn"
              title="Unconscious Bias Warning"
            >
              Blind screening is below 100% ({metrics.blind}%).{" "}
              <em>Action: Mandate blind resume reviews.</em>
            </InsightRow>
          )}
          {metrics.gender < 40 && (
            <InsightRow
              icon={AlertTriangle}
              tone="gold"
              title={`Gender Imbalance (${metrics.gender}%)`}
            >
              Audit job descriptions for inclusive language.{" "}
              <em>
                Gap: {40 - metrics.gender} pts to target.
              </em>
            </InsightRow>
          )}
          {(metrics.apac < 30 || metrics.mena < 20) && (
            <InsightRow
              icon={AlertTriangle}
              tone="gold"
              title="Geographic Concentration"
            >
              Expand sourcing to{" "}
              {metrics.apac < 30 ? "APAC" : ""}
              {metrics.apac < 30 && metrics.mena < 20 ? " & " : ""}
              {metrics.mena < 20 ? "MENA" : ""} for broader market insight.
            </InsightRow>
          )}
          {metrics.bootcamp < 20 && (
            <InsightRow
              icon={AlertTriangle}
              tone="info"
              title={`Educational Elitism (${metrics.bootcamp}%)`}
            >
              Use skills-based assessments alongside traditional degrees.
            </InsightRow>
          )}
          {!hasGap && (
            <InsightRow icon={CheckCircle2} tone="success" title="Excellent Health">
              Your metrics meet top-quartile global benchmarks (up to 33%
              profitability outperformance).
            </InsightRow>
          )}
        </div>

        {/* Export actions */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 8,
            marginTop: "1.35rem",
          }}
        >
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              ...iconBtn,
              justifyContent: "center",
              background: "var(--gold-soft)",
              border: "1px solid var(--gold-border)",
              color: "var(--gold)",
              padding: "0.9rem",
              borderRadius: 12,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              fontSize: "0.85rem",
              fontWeight: 700,
            }}
          >
            <Printer size={16} />
            <span>Print / PDF</span>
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
              padding: "0.9rem",
              borderRadius: 12,
              cursor: "pointer",
              fontFamily: "var(--font-sans)",
              fontSize: "0.85rem",
              fontWeight: 600,
            }}
          >
            <FileJson size={16} />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Research Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
          gap: "1rem",
        }}
      >
        <div
          className="pd-card"
          style={{ borderColor: "var(--ok-bd)", background: "var(--ok-bg)" }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--ok-fg)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.1em",
              marginBottom: "0.6rem",
              fontWeight: 600,
            }}
          >
            <FlaskConical size={14} /> SCIENCE BASIS
          </div>
          <div
            style={{
              color: "var(--n-f0eae0)",
              fontSize: "0.84rem",
              lineHeight: 1.68,
            }}
          >
            Blind screening removes names, photos &amp; university from
            first-round review. Research shows identical resumes with favored
            names get <strong>50% more callbacks</strong> (Bertrand &amp;
            Mullainathan, 2004).
          </div>
        </div>

        <div
          className="pd-card"
          style={{ borderColor: "var(--info-bd)", background: "var(--info-bg)" }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              color: "var(--info-fg)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              letterSpacing: "0.1em",
              marginBottom: "0.6rem",
              fontWeight: 600,
            }}
          >
            <Briefcase size={14} /> BUSINESS IMPACT
          </div>
          <div
            style={{
              color: "var(--n-f0eae0)",
              fontSize: "0.84rem",
              lineHeight: 1.68,
            }}
          >
            Companies with diverse executive teams are{" "}
            <strong>33% more likely</strong> to outperform on profitability
            (McKinsey). Diverse teams spot opportunities homogeneous teams miss.
          </div>
        </div>
      </div>
    </motion.div>
  );
}
