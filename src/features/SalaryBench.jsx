import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Sparkles, AlertTriangle, Scale, CheckCircle2, Printer,
  Copy, Check, RotateCcw, TrendingUp, Clock, ShieldAlert,
  Globe, DollarSign, Info, FileJson, ArrowUp, ArrowDown,
} from "lucide-react";
import { SALARY_DATA } from "../data.js";

/* ─────────────── CONSTANTS ─────────────── */
const CURRENCIES = [
  { id: "idr", label: "IDR", region: "Indonesia", icon: Globe },
  { id: "usd", label: "USD", region: "Global", icon: DollarSign },
];

const EXP_LEVELS = [
  { id: "entry", label: "0–2 yr", desc: "Entry" },
  { id: "mid", label: "3–5 yr", desc: "Mid-level" },
  { id: "senior", label: "5+ yr", desc: "Senior" },
];

const TONE_STYLES = {
  danger: { fg: "var(--err-fg)", bg: "var(--err-bg)", bd: "var(--err-bd)" },
  warn: { fg: "var(--warn-fg)", bg: "var(--warn-bg)", bd: "var(--warn-bd)" },
  success: { fg: "var(--ok-fg)", bg: "var(--ok-bg)", bd: "var(--ok-bd)" },
  gold: { fg: "var(--gold)", bg: "var(--gold-soft)", bd: "var(--gold-border)" },
};

const STORAGE_KEY = "pulse_salary_sim";

/* ─────────────── HELPERS ─────────────── */
function evaluateOffer(val, data) {
  const med = data[1];
  const p75 = data[2];
  if (val < med * 0.9) {
    return { acc: 35, days: 65, risk: "HIGH", tone: "danger", label: "Below Market" };
  }
  if (val < p75 * 0.95) {
    return { acc: 65, days: 40, risk: "MODERATE", tone: "warn", label: "Market Average" };
  }
  if (val <= p75 * 1.25) {
    return { acc: 85, days: 20, risk: "LOW", tone: "success", label: "Premium / HireIQ" };
  }
  return { acc: 95, days: 10, risk: "VERY LOW", tone: "gold", label: "Top 1% Tier" };
}

function readPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { currency: "idr", exp: "mid" };
    const parsed = JSON.parse(raw);
    return {
      currency: ["idr", "usd"].includes(parsed.currency) ? parsed.currency : "idr",
      exp: ["entry", "mid", "senior"].includes(parsed.exp) ? parsed.exp : "mid",
    };
  } catch {
    return { currency: "idr", exp: "mid" };
  }
}

/* ─────────────── ANIMATED NUMBER ─────────────── */
function AnimatedNumber({ value, duration = 500, prefix = "", suffix = "", size = "lg", decimals = 0 }) {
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
    lg: "clamp(2.25rem, 5vw, 3.6rem)",
  };

  return (
    <span
      style={{
        fontFamily: "var(--font-display)",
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

/* ─────────────── MAIN COMPONENT ─────────────── */
export function SalaryBench() {
  const prefs = useMemo(readPrefs, []);
  const [currency, setCurrency] = useState(prefs.currency);
  const [exp, setExp] = useState(prefs.exp);
  const [offeredSalary, setOfferedSalary] = useState(
    () => SALARY_DATA[prefs.currency][prefs.exp][1]
  );
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  const data = SALARY_DATA[currency][exp];
  const pulse = SALARY_DATA.pulse[currency];
  const unit = currency === "idr" ? "Jt IDR / bulan" : "K USD / tahun";

  const minSlider = useMemo(() => Math.floor(data[0] * 0.7), [data]);
  const maxSlider = useMemo(() => Math.ceil(data[2] * 1.5), [data]);
  const medianPct = useMemo(
    () =>
      maxSlider > minSlider
        ? Math.max(0, Math.min(100, ((data[1] - minSlider) / (maxSlider - minSlider)) * 100))
        : 50,
    [data, minSlider, maxSlider]
  );

  /* Sync offered salary on currency/exp change */
  useEffect(() => {
    setOfferedSalary(SALARY_DATA[currency][exp][1]);
  }, [currency, exp]);

  /* Persist prefs */
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ currency, exp }));
    } catch {}
  }, [currency, exp]);

  /* Cleanup */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  const pctAbove = useMemo(
    () => (data[1] > 0 ? Math.round(((pulse[0] - data[1]) / data[1]) * 100) : 0),
    [pulse, data]
  );

  const metrics = useMemo(() => evaluateOffer(offeredSalary, data), [offeredSalary, data]);
  const tone = TONE_STYLES[metrics.tone];

  /* Where is offered salary relative to median? */
  const positionVsMedian = useMemo(() => {
    const med = data[1];
    if (!med) return { dir: "flat", pct: 0 };
    const diff = ((offeredSalary - med) / med) * 100;
    return {
      dir: diff > 3 ? "above" : diff < -3 ? "below" : "flat",
      pct: Math.round(Math.abs(diff)),
    };
  }, [offeredSalary, data]);

  const formatVal = useCallback(
    (val) => {
      const formatted = Number.isInteger(val) ? val : val.toFixed(1);
      return currency === "idr" ? `Rp ${formatted} Jt/mo` : `$${formatted}k/yr`;
    },
    [currency]
  );

  const resetOffer = useCallback(() => {
    setOfferedSalary(data[1]);
  }, [data]);

  const copyReport = useCallback(async () => {
    const expMeta = EXP_LEVELS.find((e) => e.id === exp);
    const lines = [
      "HireIQ — Salary Strategy & Retention Report",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      `Currency: ${currency.toUpperCase()} (${unit})`,
      `Experience: ${expMeta ? `${expMeta.desc} (${expMeta.label})` : exp}`,
      "",
      "── Market Benchmark ──",
      `25th Percentile: ${data[0]} ${unit}`,
      `Median (50th): ${data[1]} ${unit}`,
      `75th Percentile: ${data[2]} ${unit}`,
      `HireIQ Range: ${pulse[0]}–${pulse[1]} ${unit} (+${pctAbove}% vs median)`,
      "",
      "── Simulated Offer ──",
      `Offered: ${formatVal(offeredSalary)} (${metrics.label})`,
      `Acceptance Rate: ${metrics.acc}%`,
      `Time to Fill: ${metrics.days} days`,
      `1-Year Turnover Risk: ${metrics.risk}`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  }, [currency, exp, unit, data, pulse, pctAbove, offeredSalary, formatVal, metrics]);

  const exportJSON = useCallback(() => {
    const payload = {
      generated: new Date().toISOString(),
      currency,
      exp,
      unit,
      benchmark: {
        p25: data[0],
        median: data[1],
        p75: data[2],
        hireiqRange: pulse,
        pctAboveMedian: pctAbove,
      },
      offer: {
        amount: offeredSalary,
        metrics,
      },
      positionVsMedian,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-salary-strategy.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [currency, exp, unit, data, pulse, pctAbove, offeredSalary, metrics, positionVsMedian]);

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
          Module 03 — Compensation Intelligence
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
          Salary Strategy &amp; Retention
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
          Benchmark market percentiles and simulate how your salary offer impacts
          acceptance rate, hiring speed, and 1-year turnover risk.
        </p>
      </div>

      {/* Filters */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "0.75rem",
          marginBottom: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {CURRENCIES.map(({ id, label, icon: Icon }) => {
            const active = currency === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCurrency(id)}
                aria-pressed={active}
                style={{
                  ...iconBtn,
                  background: active
                    ? "linear-gradient(125deg, var(--gold), var(--gold-bright))"
                    : "var(--surface-glass)",
                  border: `1px solid ${active ? "var(--gold)" : "var(--border-subtle)"}`,
                  color: active ? "#141210" : "var(--n-aaa)",
                  padding: "0.55rem 1.05rem",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.74rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  borderRadius: 10,
                  cursor: "pointer",
                }}
              >
                <Icon size={13} />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {EXP_LEVELS.map(({ id, label }) => {
            const active = exp === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setExp(id)}
                aria-pressed={active}
                style={{
                  background: active ? "var(--gold-soft)" : "var(--surface-glass)",
                  border: `1px solid ${active ? "var(--gold-border)" : "var(--border-subtle)"}`,
                  color: active ? "var(--gold)" : "var(--n-999)",
                  padding: "0.55rem 1rem",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.74rem",
                  fontWeight: active ? 700 : 500,
                  letterSpacing: "0.06em",
                  borderRadius: 10,
                  cursor: "pointer",
                }}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Percentile Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "1rem",
          marginBottom: "1.25rem",
        }}
      >
        {[
          { label: "25th Percentile", val: data[0], sub: "Market floor", c: "var(--n-999)" },
          { label: "Median (50th)", val: data[1], sub: "Market center", c: "var(--n-f0eae0)" },
          { label: "75th Percentile", val: data[2], sub: "Market ceiling", c: "var(--gold)" },
        ].map((d) => (
          <div key={d.label} className="pd-card" style={{ textAlign: "center" }}>
            <div
              style={{
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.66rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              {d.label}
            </div>
            <div
              style={{
                color: d.c,
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.5rem, 3vw, 2rem)",
                fontWeight: 700,
                marginTop: "0.45rem",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {d.val}
            </div>
            <div
              style={{
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
                marginTop: "0.2rem",
              }}
            >
              {unit} · {d.sub}
            </div>
          </div>
        ))}
      </div>

      {/* HireIQ Positioning Card */}
      <div
        className="pd-card"
        style={{
          borderColor: "var(--gold-border)",
          background: "var(--gold-soft)",
          marginBottom: "1.75rem",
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
            marginBottom: "0.9rem",
            fontWeight: 600,
          }}
        >
          <Sparkles size={14} />
          <span>HireIQ Positioning — Premium Employer Strategy</span>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "1rem",
          }}
        >
          <div>
            <div
              style={{
                color: "var(--n-f0eae0)",
                fontFamily: "var(--font-display)",
                fontSize: "clamp(1.75rem, 3.5vw, 2.3rem)",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {pulse[0]} – {pulse[1]}
            </div>
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                marginTop: 2,
              }}
            >
              {unit}
            </div>
          </div>
          <div
            style={{
              background: "var(--ok-bg)",
              border: "1px solid var(--ok-bd)",
              borderRadius: 12,
              padding: "0.75rem 1.25rem",
              textAlign: "center",
            }}
          >
            <div
              style={{
                color: "var(--ok-fg)",
                fontFamily: "var(--font-mono)",
                fontWeight: 700,
                fontSize: "1.3rem",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {pctAbove >= 0 ? `+${pctAbove}%` : `${pctAbove}%`}
            </div>
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.65rem",
              }}
            >
              vs market median
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Retention Simulator */}
      <div className="pd-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: "0.6rem",
            marginBottom: "1.25rem",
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
              fontWeight: 600,
            }}
          >
            <TrendingUp size={14} />
            <span>Interactive Retention Simulator</span>
          </div>
          <button
            type="button"
            onClick={resetOffer}
            style={{
              ...iconBtn,
              padding: "5px 10px",
              borderRadius: 8,
              border: "1px solid var(--border-subtle)",
              background: "var(--surface-glass)",
              color: "var(--n-ccc)",
              fontSize: "0.72rem",
              cursor: "pointer",
            }}
            title="Kembalikan ke median pasar"
          >
            <RotateCcw size={12} />
            <span>Median</span>
          </button>
        </div>

        <div style={{ textAlign: "center", padding: "0.5rem 0 1rem" }}>
          <div
            style={{
              color: tone.fg,
              marginBottom: "0.6rem",
              transition: "color 0.25s ease",
            }}
          >
            <AnimatedNumber
              value={offeredSalary}
              size="lg"
              decimals={currency === "idr" ? 1 : 0}
              prefix={currency === "idr" ? "Rp " : "$"}
              suffix={currency === "idr" ? " Jt" : "k"}
            />
          </div>

          <div
            style={{
              display: "inline-flex",
              gap: 8,
              alignItems: "center",
              marginBottom: "1.75rem",
              flexWrap: "wrap",
              justifyContent: "center",
            }}
          >
            <span
              className="pd-badge"
              data-dot="false"
              style={{
                background: tone.bg,
                border: `1px solid ${tone.bd}`,
                color: tone.fg,
                fontSize: "0.76rem",
                padding: "0.35rem 0.9rem",
              }}
            >
              {metrics.label} Strategy
            </span>

            {/* Position vs median badge */}
            {positionVsMedian.dir !== "flat" && (
              <span
                className="pd-badge"
                data-dot="false"
                style={{
                  fontSize: "0.72rem",
                  color:
                    positionVsMedian.dir === "above"
                      ? "var(--ok-fg)"
                      : "var(--warn-fg)",
                  borderColor:
                    positionVsMedian.dir === "above"
                      ? "var(--ok-bd)"
                      : "var(--warn-bd)",
                  background:
                    positionVsMedian.dir === "above"
                      ? "var(--ok-bg)"
                      : "var(--warn-bg)",
                }}
              >
                {positionVsMedian.dir === "above" ? (
                  <ArrowUp size={11} />
                ) : (
                  <ArrowDown size={11} />
                )}
                {positionVsMedian.pct}% {positionVsMedian.dir} median
              </span>
            )}
          </div>

          <div style={{ maxWidth: 620, margin: "0 auto", position: "relative" }}>
            <input
              type="range"
              min={minSlider}
              max={maxSlider}
              step={currency === "idr" ? 0.5 : 2}
              value={offeredSalary}
              aria-label="Simulated salary offer"
              aria-valuetext={`${formatVal(offeredSalary)} (${metrics.label})`}
              onChange={(e) => setOfferedSalary(parseFloat(e.target.value))}
              style={{
                width: "100%",
                accentColor: tone.fg,
                cursor: "pointer",
                position: "relative",
                zIndex: 2,
                margin: 0,
              }}
            />
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                top: -2,
                left: `calc(${medianPct}% - 1px)`,
                width: 2,
                height: 20,
                background: "var(--gold)",
                borderRadius: 1,
                opacity: 0.75,
                pointerEvents: "none",
                zIndex: 1,
              }}
            />
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "0.45rem",
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
              }}
            >
              <span>Low ({formatVal(minSlider)})</span>
              <span style={{ color: "var(--gold)" }}>Median ({formatVal(data[1])})</span>
              <span>High ({formatVal(maxSlider)})</span>
            </div>
          </div>
        </div>

        {/* 3 Impact Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "1rem",
            marginTop: "1.25rem",
          }}
        >
          {[
            {
              icon: TrendingUp,
              label: "Offer Acceptance Rate",
              value: `${metrics.acc}%`,
              sub: "Likelihood candidate signs",
            },
            {
              icon: Clock,
              label: "Time to Fill Role",
              value: `${metrics.days} days`,
              sub: "Average days vacant",
            },
            {
              icon: ShieldAlert,
              label: "1-Year Turnover Risk",
              value: metrics.risk,
              sub: "Probability of early resignation",
            },
          ].map(({ icon: Icon, label, value, sub }) => (
            <div
              key={label}
              style={{
                background: "var(--surface-glass)",
                border: `1px solid ${tone.bd}`,
                borderRadius: 12,
                padding: "1.25rem",
                textAlign: "center",
                transition: "border-color 0.25s ease",
              }}
            >
              <Icon size={18} style={{ color: tone.fg, margin: "0 auto 0.5rem" }} />
              <div
                style={{
                  color: "var(--n-999)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.66rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "0.45rem",
                }}
              >
                {label}
              </div>
              <div
                style={{
                  color: tone.fg,
                  fontFamily: "var(--font-mono)",
                  fontSize: "1.75rem",
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {value}
              </div>
              <div style={{ color: "var(--n-888)", fontSize: "0.78rem", marginTop: "0.35rem" }}>
                {sub}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strategic Impact Report */}
      <div className="pd-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            paddingBottom: "0.55rem",
            marginBottom: "1rem",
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
              fontWeight: 600,
            }}
          >
            <Info size={14} />
            <span>Strategic Impact Report</span>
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
          >
            {copied ? <Check size={12} /> : <Copy size={12} />}
            <span>{copied ? "Tersalin" : "Salin"}</span>
          </button>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "flex-start",
            color: "var(--n-aaa)",
            fontSize: "0.88rem",
            lineHeight: 1.7,
            marginBottom: "1.35rem",
          }}
        >
          {offeredSalary < data[1] * 0.9 && (
            <>
              <AlertTriangle
                size={18}
                style={{ color: "var(--err-fg)", marginTop: 3, flexShrink: 0 }}
              />
              <span>
                <strong style={{ color: "var(--err-fg)" }}>Warning:</strong> The offered
                salary is significantly below the market median. While it seems like
                saving money upfront, it leads to a slow{" "}
                <strong>{metrics.days}-day hiring cycle</strong> and a{" "}
                <strong>{metrics.risk} risk</strong> of turnover. Replacing and
                retraining staff usually costs more than paying competitively.
              </span>
            </>
          )}
          {offeredSalary >= data[1] * 0.9 && offeredSalary < data[2] * 0.95 && (
            <>
              <Scale
                size={18}
                style={{ color: "var(--warn-fg)", marginTop: 3, flexShrink: 0 }}
              />
              <span>
                <strong style={{ color: "var(--warn-fg)" }}>Analysis:</strong> This offer
                sits near market standard. You have a fair{" "}
                <strong>{metrics.acc}% chance</strong> of securing the candidate, though
                top-tier talent remains vulnerable to competing offers. Turnover risk is{" "}
                <strong>{metrics.risk}</strong>.
              </span>
            </>
          )}
          {offeredSalary >= data[2] * 0.95 && (
            <>
              <CheckCircle2
                size={18}
                style={{ color: tone.fg, marginTop: 3, flexShrink: 0 }}
              />
              <span>
                <strong style={{ color: tone.fg }}>HireIQ Premium Strategy:</strong>{" "}
                Offering a top-percentile package turns compensation into a retention
                edge. Hiring time drops to around{" "}
                <strong>{metrics.days} days</strong>, with{" "}
                <strong>{metrics.risk} turnover risk</strong>—avoiding costly churn.
              </span>
            </>
          )}
        </div>

        {/* Export actions */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))",
            gap: 8,
          }}
        >
          <button
            type="button"
            onClick={() => window.print()}
            style={{
              ...iconBtn,
              justifyContent: "center",
              background: "linear-gradient(125deg, var(--gold), var(--gold-bright))",
              border: "none",
              color: "#141210",
              padding: "0.9rem",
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
