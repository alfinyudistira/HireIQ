import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Legend,
} from "recharts";
import {
  BarChart3, Zap, CheckCircle2, Scale, AlertTriangle,
  TrendingDown, TrendingUp, Trophy, Printer, Sparkles,
  Copy, Check, Download, FileJson, FileSpreadsheet,
  Clock, Target, Users, Percent, Info, RefreshCw,
} from "lucide-react";

/* ─────────────── HELPERS ─────────────── */
const INITIAL = { total: 0, strongHires: 0, avgScore: 0, scores: [] };

function readStats() {
  try {
    const raw = localStorage.getItem("pulse_stats");
    if (!raw) return INITIAL;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return INITIAL;
    const scores = Array.isArray(parsed.scores)
      ? parsed.scores.filter((n) => typeof n === "number" && Number.isFinite(n))
      : [];
    return {
      total: Number(parsed.total) || scores.length,
      strongHires: Number(parsed.strongHires) || 0,
      avgScore: Number(parsed.avgScore) || 0,
      scores,
    };
  } catch {
    return INITIAL;
  }
}

function relativeTime(ts) {
  if (!ts) return "";
  const diff = Date.now() - ts;
  const m = Math.floor(diff / 60000);
  if (m < 1) return "baru saja";
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  return `${d} hari lalu`;
}

/* ─────────────── ANIMATED NUMBER ─────────────── */
function AnimatedNumber({ value, decimals = 0, color = "var(--gold)", size = "lg" }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const end = parseFloat(value) || 0;
    if (reduce || end === 0) {
      setDisplay(end);
      return;
    }
    const start = performance.now();
    const duration = 900;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(end * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, reduce]);

  const sizes = {
    sm: "clamp(1.2rem, 2.2vw, 1.6rem)",
    md: "clamp(1.6rem, 3vw, 2.2rem)",
    lg: "clamp(2.2rem, 4vw, 3rem)",
  };

  return (
    <span
      style={{
        color,
        fontFamily: "var(--font-mono)",
        fontVariantNumeric: "tabular-nums",
        fontSize: sizes[size] || sizes.lg,
        fontWeight: 700,
        lineHeight: 1.1,
      }}
    >
      {decimals > 0 ? display.toFixed(decimals) : Math.round(display)}
    </span>
  );
}

/* ─────────────── SPARKLINE (mini trend) ─────────────── */
function Sparkline({ scores, height = 34, width = 100 }) {
  if (!scores.length) return null;
  const max = 5;
  const min = 0;
  const stepX = scores.length > 1 ? width / (scores.length - 1) : 0;
  const points = scores
    .map((s, i) => {
      const x = i * stepX;
      const y = height - ((s - min) / (max - min)) * height;
      return `${x},${y}`;
    })
    .join(" ");
  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ overflow: "visible" }}
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="var(--gold)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.85"
      />
      {scores.length > 0 && (
        <circle
          cx={(scores.length - 1) * stepX}
          cy={height - (scores[scores.length - 1] / max) * height}
          r="2.5"
          fill="var(--gold)"
        />
      )}
    </svg>
  );
}

/* ─────────────── CUSTOM TOOLTIP ─────────────── */
function CustomTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0];
  return (
    <div
      style={{
        background: "var(--surface-glass-strong)",
        border: "1px solid var(--gold-border)",
        borderRadius: 10,
        padding: "8px 12px",
        fontSize: "0.78rem",
        color: "var(--n-f0eae0)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        fontFamily: "var(--font-sans)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.35)",
      }}
    >
      <strong style={{ color: "var(--gold)" }}>{d.name || d.payload?.range}</strong>
      <div style={{ color: "var(--n-aaa)", fontSize: "0.72rem", marginTop: 2 }}>
        {d.value} {d.value === 1 ? "candidate" : "candidates"}
      </div>
    </div>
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
        marginBottom: "1.1rem",
        paddingBottom: "0.5rem",
        borderBottom: "1px solid var(--border-subtle)",
      }}
    >
      {Icon && <Icon size={14} strokeWidth={1.9} />}
      <span>{children}</span>
    </div>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function ExecutiveBI() {
  const [stats, setStats] = useState(readStats);
  const [copied, setCopied] = useState(false);
  const [refreshed, setRefreshed] = useState(false);
  const copyTimer = useRef(null);
  const refreshTimer = useRef(null);

  /* Re-read stats on window focus (live-ish update) */
  useEffect(() => {
    const onFocus = () => setStats(readStats());
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      if (refreshTimer.current) clearTimeout(refreshTimer.current);
    },
    []
  );

  /* Derived stats */
  const { total, scores } = stats;
  const avgNum = useMemo(
    () => (total > 0 ? scores.reduce((a, b) => a + b, 0) / total : 0),
    [scores, total]
  );
  const avgScore = avgNum.toFixed(2);
  const strongHires = useMemo(() => scores.filter((s) => s >= 4).length, [scores]);
  const maybeHires = useMemo(
    () => scores.filter((s) => s >= 3 && s < 4).length,
    [scores]
  );
  const noHires = useMemo(() => scores.filter((s) => s < 3).length, [scores]);
  const hireRate = total > 0 ? Math.round((strongHires / total) * 100) : 0;
  const noHireRate = total > 0 ? Math.round((noHires / total) * 100) : 0;

  /* Trend: compare last 3 avg vs previous 3 */
  const trend = useMemo(() => {
    if (scores.length < 4) return null;
    const recent = scores.slice(-3);
    const prior = scores.slice(-6, -3);
    if (!prior.length) return null;
    const recentAvg = recent.reduce((a, b) => a + b, 0) / recent.length;
    const priorAvg = prior.reduce((a, b) => a + b, 0) / prior.length;
    const delta = recentAvg - priorAvg;
    if (Math.abs(delta) < 0.15) return { dir: "flat", delta };
    return { dir: delta > 0 ? "up" : "down", delta };
  }, [scores]);

  /* Decision breakdown */
  const decisionData = useMemo(
    () =>
      [
        { name: "Strong Hire", value: strongHires, color: "#74C476" },
        { name: "Maybe / Hire", value: maybeHires, color: "#C8A97E" },
        { name: "No Hire", value: noHires, color: "#E8835A" },
      ].filter((d) => d.value > 0),
    [strongHires, maybeHires, noHires]
  );

  /* Score histogram */
  const buckets = useMemo(
    () =>
      [0, 1, 2, 3, 4, 5].map((n) => ({
        range: `${n}.0`,
        count: scores.filter((s) => Math.floor(s) === n).length,
      })),
    [scores]
  );

  /* Latest evaluation timestamp (approximate — from stats) */
  const latestScore = scores.length ? scores[scores.length - 1] : null;

  /* Insights */
  const insights = useMemo(() => {
    const arr = [];
    if (avgNum >= 4)
      arr.push({
        icon: CheckCircle2,
        color: "var(--ok-fg)",
        title: "Excellent Talent Pool",
        body: `Average score ${avgScore}/5.00 indicates a high-quality applicant pipeline. Your sourcing strategy is working.`,
        tone: "success",
      });
    if (avgNum >= 3 && avgNum < 4)
      arr.push({
        icon: Scale,
        color: "var(--gold)",
        title: "Average Pool Quality",
        body: `Score of ${avgScore}/5.00. Consider raising your sourcing bar via referrals or niche job boards.`,
        tone: "neutral",
      });
    if (avgNum > 0 && avgNum < 3)
      arr.push({
        icon: AlertTriangle,
        color: "var(--warn-fg)",
        title: "Weak Talent Pool",
        body: `Average ${avgScore}/5.00. Revisit job description requirements and sourcing channels.`,
        tone: "warn",
      });
    if (hireRate < 20 && total >= 3)
      arr.push({
        icon: TrendingDown,
        color: "var(--warn-fg)",
        title: `Low Conversion Rate (${hireRate}%)`,
        body: "Less than 1 in 5 candidates meet the bar. Review sourcing quality or rubric strictness.",
        tone: "warn",
      });
    if (hireRate >= 50)
      arr.push({
        icon: Trophy,
        color: "var(--ok-fg)",
        title: `High Conversion (${hireRate}%)`,
        body: "Over half your candidates are Strong Hires. Validate that scoring isn't too lenient.",
        tone: "success",
      });
    if (total >= 5)
      arr.push({
        icon: BarChart3,
        color: "var(--info-fg)",
        title: "Sample Size",
        body: `${total} evaluations completed. Data reliability is ${total >= 10 ? "HIGH" : "MODERATE"}. ${total < 10 ? `Add ${10 - total} more to reach high-confidence threshold.` : "Statistical patterns are now meaningful."}`,
        tone: "info",
      });
    return arr;
  }, [avgNum, avgScore, hireRate, total]);

  /* Copy insights as text */
  const copyInsights = useCallback(async () => {
    const txt = [
      "HireIQ — Executive BI Report",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      `Total Evaluated: ${total}`,
      `Average Score: ${avgScore} / 5.00`,
      `Strong Hire Rate: ${hireRate}%`,
      `No Hire Rate: ${noHireRate}%`,
      "",
      "Insights:",
      ...insights.map((i) => `- ${i.title}: ${i.body}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {
      /* clipboard blocked */
    }
  }, [total, avgScore, hireRate, noHireRate, insights]);

  /* Export JSON */
  const exportJSON = () => {
    const payload = {
      generated: new Date().toISOString(),
      stats,
      derived: {
        avgScore: avgNum,
        strongHires,
        maybeHires,
        noHires,
        hireRate,
        noHireRate,
        decisionData,
        buckets,
      },
      insights: insights.map((i) => ({ title: i.title, body: i.body })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-executive-bi.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  /* Manual refresh */
  const refresh = () => {
    setStats(readStats());
    setRefreshed(true);
    if (refreshTimer.current) clearTimeout(refreshTimer.current);
    refreshTimer.current = setTimeout(() => setRefreshed(false), 1600);
  };

  const iconRow = { display: "inline-flex", alignItems: "center", gap: 7 };

  /* Shared chart props */
  const tooltipStyle = {
    backgroundColor: "var(--surface-elevated)",
    border: "1px solid var(--gold-border)",
    borderRadius: 10,
    fontSize: "0.78rem",
    color: "var(--n-f0eae0)",
    fontFamily: "var(--font-sans)",
  };

  /* ─────────────── RENDER ─────────────── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 1120, margin: "0 auto" }}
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
              Module 08 — Business Intelligence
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
              Executive Command Center
            </h2>
            <p style={{ color: "var(--n-999)", fontSize: "0.9rem", margin: 0 }}>
              Real-time analytics from your hiring pipeline. Updates on window focus.
            </p>
          </div>

          <button
            type="button"
            onClick={refresh}
            style={{
              ...iconRow,
              padding: "7px 12px",
              borderRadius: 10,
              border: "1px solid var(--border-subtle)",
              background: refreshed ? "var(--ok-bg)" : "var(--surface-glass)",
              color: refreshed ? "var(--ok-fg)" : "var(--n-ccc)",
              fontSize: "0.78rem",
              fontWeight: 500,
              cursor: "pointer",
              transition: "all 0.25s ease",
            }}
            title="Segarkan data dari sesi saat ini"
          >
            {refreshed ? <Check size={14} /> : <RefreshCw size={14} />}
            <span>{refreshed ? "Diperbarui" : "Refresh"}</span>
          </button>
        </div>
      </div>

      {total === 0 ? (
        /* ─── EMPTY STATE ─── */
        <div className="pd-empty" style={{ padding: "4.5rem 2rem" }}>
          <BarChart3 size={36} strokeWidth={1.5} style={{ color: "var(--gold)" }} />
          <div
            style={{
              color: "var(--n-f0eae0)",
              fontFamily: "var(--font-display)",
              fontSize: "1.5rem",
              fontWeight: 600,
            }}
          >
            No Evaluation Data Yet
          </div>
          <p
            style={{
              color: "var(--n-999)",
              fontSize: "0.86rem",
              maxWidth: 340,
              margin: 0,
            }}
          >
            Evaluate candidates in the Fit Calculator tab to unlock real-time
            executive analytics and distribution charts.
          </p>
          <span
            className="pd-badge"
            data-tone="gold"
            data-dot="false"
            style={{ marginTop: 8 }}
          >
            <Zap size={12} /> Fit Calculator → Save Evaluation → View BI
          </span>
        </div>
      ) : (
        <>
          {/* ─── KPI ROW ─── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "1rem",
              marginBottom: "1.25rem",
            }}
          >
            {[
              {
                label: "Total Evaluated",
                val: total,
                decimals: 0,
                color: "var(--n-f0eae0)",
                sub: "candidates processed",
                icon: Users,
              },
              {
                label: "Avg. Merit Score",
                val: avgScore,
                decimals: 2,
                color: "var(--gold)",
                sub: "weighted average / 5.00",
                icon: Target,
              },
              {
                label: "Strong Hire Rate",
                val: hireRate,
                decimals: 0,
                color: "var(--ok-fg)",
                sub: "% scoring 4.0+",
                suffix: "%",
                icon: TrendingUp,
              },
              {
                label: "No Hire Rate",
                val: noHireRate,
                decimals: 0,
                color: "var(--warn-fg)",
                sub: "% below threshold",
                suffix: "%",
                icon: TrendingDown,
              },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <motion.div
                  key={kpi.label}
                  className="pd-card"
                  whileHover={{ y: -3 }}
                  style={{
                    textAlign: "center",
                    position: "relative",
                    overflow: "hidden",
                  }}
                >
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 3,
                      background: kpi.color,
                      opacity: 0.75,
                    }}
                  />
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.65rem",
                    }}
                  >
                    <div
                      style={{
                        color: "var(--n-999)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.66rem",
                        letterSpacing: "0.1em",
                        textTransform: "uppercase",
                      }}
                    >
                      {kpi.label}
                    </div>
                    <Icon
                      size={14}
                      strokeWidth={1.8}
                      style={{ color: kpi.color, opacity: 0.85 }}
                    />
                  </div>
                  <div style={{ display: "inline-flex", alignItems: "baseline", gap: 2 }}>
                    <AnimatedNumber
                      value={kpi.val}
                      decimals={kpi.decimals}
                      color={kpi.color}
                    />
                    {kpi.suffix && (
                      <span
                        style={{
                          color: kpi.color,
                          fontFamily: "var(--font-mono)",
                          fontSize: "1.35rem",
                          fontWeight: 600,
                        }}
                      >
                        {kpi.suffix}
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      color: "var(--n-888)",
                      fontSize: "0.74rem",
                      marginTop: "0.45rem",
                    }}
                  >
                    {kpi.sub}
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* ─── TREND + SPARKLINE CARD ─── */}
          {trend && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="pd-card"
              style={{
                marginBottom: "1.25rem",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 12,
                    border: "1px solid var(--gold-border)",
                    background: "var(--gold-soft)",
                    display: "grid",
                    placeItems: "center",
                    color: "var(--gold)",
                  }}
                >
                  {trend.dir === "up" ? (
                    <TrendingUp size={18} />
                  ) : trend.dir === "down" ? (
                    <TrendingDown size={18} />
                  ) : (
                    <BarChart3 size={18} />
                  )}
                </div>
                <div>
                  <div
                    style={{
                      fontSize: "0.72rem",
                      color: "var(--n-999)",
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    Trend (last 3 vs prior 3)
                  </div>
                  <div
                    style={{
                      fontSize: "0.95rem",
                      fontWeight: 600,
                      color:
                        trend.dir === "up"
                          ? "var(--ok-fg)"
                          : trend.dir === "down"
                            ? "var(--warn-fg)"
                            : "var(--n-aaa)",
                    }}
                  >
                    {trend.dir === "flat"
                      ? "Stabil"
                      : `${trend.dir === "up" ? "+" : ""}${trend.delta.toFixed(2)} pts`}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      fontSize: "0.7rem",
                      color: "var(--n-999)",
                      fontFamily: "var(--font-mono)",
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                    }}
                  >
                    Latest Score
                  </div>
                  <div
                    style={{
                      fontSize: "0.95rem",
                      fontWeight: 600,
                      color: "var(--gold)",
                    }}
                  >
                    {latestScore?.toFixed?.(1) ?? "—"} / 5
                  </div>
                </div>
                <Sparkline scores={scores} width={140} height={36} />
              </div>
            </motion.div>
          )}

          {/* ─── CHARTS ROW ─── */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
              gap: "1.25rem",
              marginBottom: "1.25rem",
            }}
          >
            {/* Decision Breakdown */}
            <div className="pd-card">
              <SectionHeader icon={BarChart3}>Hiring Quality Distribution</SectionHeader>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart
                  data={decisionData}
                  margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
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
                    allowDecimals={false}
                    tick={{ fill: "var(--n-888)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{ fill: "var(--gold-soft)" }}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                    {decisionData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Score Distribution */}
            <div className="pd-card">
              <SectionHeader icon={BarChart3}>Score Distribution Histogram</SectionHeader>
              <ResponsiveContainer width="100%" height={230}>
                <BarChart
                  data={buckets}
                  margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-subtle)"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="range"
                    tick={{
                      fill: "var(--n-999)",
                      fontSize: 11,
                      fontFamily: "var(--font-mono)",
                    }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fill: "var(--n-888)", fontSize: 10 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    content={<CustomTooltip />}
                    cursor={{ fill: "var(--gold-soft)" }}
                  />
                  <Bar dataKey="count" name="Candidates" fill="#6BAED6" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* ─── PIPELINE HEALTH SUMMARY ─── */}
          <div className="pd-card" style={{ marginBottom: "1.25rem" }}>
            <SectionHeader icon={Percent}>Pipeline Health Summary</SectionHeader>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                gap: "0.85rem",
              }}
            >
              {[
                { label: "Evaluated", count: total, color: "#6BAED6", pct: 100 },
                {
                  label: "Strong Hire",
                  count: strongHires,
                  color: "#74C476",
                  pct: total > 0 ? Math.round((strongHires / total) * 100) : 0,
                },
                {
                  label: "Under Review",
                  count: maybeHires,
                  color: "#C8A97E",
                  pct: total > 0 ? Math.round((maybeHires / total) * 100) : 0,
                },
                {
                  label: "Rejected",
                  count: noHires,
                  color: "#E8835A",
                  pct: total > 0 ? Math.round((noHires / total) * 100) : 0,
                },
              ].map((stage) => (
                <div
                  key={stage.label}
                  style={{
                    textAlign: "center",
                    background: "var(--surface-glass)",
                    borderRadius: 12,
                    padding: "1.15rem",
                    border: "1px solid var(--border-subtle)",
                  }}
                >
                  <div
                    style={{
                      color: stage.color,
                      fontFamily: "var(--font-mono)",
                      fontSize: "1.85rem",
                      fontWeight: 700,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {stage.count}
                  </div>
                  <div
                    style={{
                      color: "var(--n-f0eae0)",
                      fontSize: "0.82rem",
                      fontWeight: 500,
                      margin: "0.2rem 0",
                    }}
                  >
                    {stage.label}
                  </div>
                  <div className="pd-progress" style={{ marginTop: "0.65rem" }}>
                    <motion.span
                      initial={{ width: 0 }}
                      animate={{ width: `${stage.pct}%` }}
                      transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                      style={{ background: stage.color }}
                    />
                  </div>
                  <div
                    style={{
                      color: "var(--n-999)",
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.66rem",
                      marginTop: "0.4rem",
                    }}
                  >
                    {stage.pct}% of total
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* ─── INSIGHT REPORT ─── */}
          <div className="pd-card">
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                width: "100%",
                marginBottom: "1rem",
                paddingBottom: "0.5rem",
                borderBottom: "1px solid var(--border-subtle)",
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div
                style={{
                  ...iconRow,
                  color: "var(--gold)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.7rem",
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                }}
              >
                <Sparkles size={14} />
                <span>Auto-Generated Pipeline Insights</span>
              </div>
              <button
                type="button"
                onClick={copyInsights}
                style={{
                  ...iconRow,
                  padding: "5px 10px",
                  borderRadius: 8,
                  border: "1px solid var(--border-subtle)",
                  background: "var(--surface-glass)",
                  color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
                  fontSize: "0.72rem",
                  cursor: "pointer",
                }}
                title="Salin insight sebagai teks"
              >
                {copied ? <Check size={12} /> : <Copy size={12} />}
                <span>{copied ? "Tersalin" : "Salin"}</span>
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gap: "0.75rem",
                fontSize: "0.86rem",
                color: "var(--n-aaa)",
                lineHeight: 1.65,
              }}
            >
              {insights.length === 0 && (
                <div
                  style={{
                    ...iconRow,
                    color: "var(--n-999)",
                    justifyContent: "center",
                    padding: "1rem",
                  }}
                >
                  <Info size={14} />
                  <span>Tambahkan lebih banyak evaluasi untuk melihat insight.</span>
                </div>
              )}
              {insights.map(({ icon: Icon, color, title, body }, i) => (
                <motion.div
                  key={title}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.35, delay: 0.05 * i }}
                  style={{ display: "flex", gap: 8, alignItems: "flex-start" }}
                >
                  <Icon
                    size={16}
                    color={color}
                    style={{ marginTop: 3, flexShrink: 0 }}
                  />
                  <span>
                    <strong style={{ color }}>{title}:</strong> {body}
                  </span>
                </motion.div>
              ))}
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
                  ...iconRow,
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
                  ...iconRow,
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
        </>
      )}
    </motion.div>
  );
}
