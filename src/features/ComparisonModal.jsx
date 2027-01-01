import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  Tooltip, Legend, ResponsiveContainer, Radar, RadarChart,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import {
  X, Scale, Trophy, GitCompareArrows, Copy, Check, FileJson,
  TrendingUp, ArrowRight, Sparkles,
} from "lucide-react";
import { COMPETENCIES } from "../data.js";

/* ─────────────── CONSTANTS ─────────────── */
const COLORS = ["#C8A97E", "#6BAED6"];

const formatIDR = (val) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);

/* ─────────────── CUSTOM RADAR TOOLTIP ─────────────── */
function CustomRadarTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const a = payload.find((p) => p.dataKey === "candA");
  const b = payload.find((p) => p.dataKey === "candB");
  if (!a && !b) return null;
  const gap = (a?.value || 0) - (b?.value || 0);
  const leader = gap > 0 ? "A" : gap < 0 ? "B" : null;

  return (
    <div
      style={{
        background: "var(--surface-glass-strong)",
        border: "1px solid var(--gold-border)",
        borderRadius: 10,
        padding: "10px 14px",
        fontSize: "0.75rem",
        color: "var(--n-f0eae0)",
        backdropFilter: "blur(14px)",
        WebkitBackdropFilter: "blur(14px)",
        fontFamily: "var(--font-mono)",
        boxShadow: "0 12px 28px rgba(0,0,0,0.4)",
      }}
    >
      <strong
        style={{
          color: "var(--gold)",
          display: "block",
          marginBottom: 6,
          fontSize: "0.78rem",
        }}
      >
        {label}
      </strong>
      {a && (
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: COLORS[0],
            }}
          />
          <span>Candidate A: {a.value}/5</span>
        </div>
      )}
      {b && (
        <div
          style={{
            display: "flex",
            gap: 6,
            alignItems: "center",
            marginTop: 2,
          }}
        >
          <span
            style={{
              width: 8,
              height: 8,
              borderRadius: 2,
              background: COLORS[1],
            }}
          />
          <span>Candidate B: {b.value}/5</span>
        </div>
      )}
      {leader && (
        <div
          style={{
            marginTop: 6,
            paddingTop: 6,
            borderTop: "1px solid var(--border-subtle)",
            color: leader === "A" ? COLORS[0] : COLORS[1],
            fontWeight: 600,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {leader} leads by {Math.abs(gap).toFixed(1)}
        </div>
      )}
    </div>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function ComparisonModal({ candidates = [], onClose }) {
  const reduce = useReducedMotion();
  const modalRef = useRef(null);
  const previouslyFocused = useRef(null);
  const copyTimer = useRef(null);

  const [selected, setSelected] = useState([
    0,
    Math.min(1, Math.max(0, candidates.length - 1)),
  ]);
  const [copied, setCopied] = useState(false);

  /* ── Body scroll lock + focus management ── */
  useEffect(() => {
    previouslyFocused.current = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = setTimeout(() => {
      const firstBtn = modalRef.current?.querySelector(
        'button, [href], input, select'
      );
      firstBtn?.focus?.();
    }, 60);

    return () => {
      document.body.style.overflow = prevOverflow;
      previouslyFocused.current?.focus?.();
      clearTimeout(focusTimer);
    };
  }, []);

  /* ── Keyboard: Escape + focus trap ── */
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === "Escape") {
        // Guard: don't close if a select dropdown is focused (browser handles)
        if (document.activeElement?.tagName === "SELECT") return;
        onClose?.();
        return;
      }
      if (e.key === "Tab" && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (!focusables.length) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  /* ── Timer cleanup ── */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  /* ── Candidate refs ── */
  const a = candidates[selected[0]];
  const b = candidates[selected[1]];

  const labelA = a ? a.name.split(" ")[0] : "Candidate A";
  const labelB = b ? b.name.split(" ")[0] : "Candidate B";
  const sameLabel = labelA === labelB;

  /* ── Radar data ── */
  const radarData = useMemo(() => {
    if (!a || !b) return [];
    return COMPETENCIES.map((c) => ({
      subject: c.short,
      candA: a.scores?.[c.id] || 0,
      candB: b.scores?.[c.id] || 0,
      fullMark: 5,
    }));
  }, [a, b]);

  /* ── Comparison analytics ── */
  const analytics = useMemo(() => {
    if (!a || !b) return null;
    let winsA = 0;
    let winsB = 0;
    let ties = 0;
    let biggest = { gap: 0, id: null, label: "", winner: null };

    COMPETENCIES.forEach((c) => {
      const sa = a.scores?.[c.id] || 0;
      const sb = b.scores?.[c.id] || 0;
      if (sa > sb) winsA++;
      else if (sb > sa) winsB++;
      else ties++;

      const gap = Math.abs(sa - sb);
      if (gap > biggest.gap) {
        biggest = {
          gap,
          id: c.id,
          label: c.short,
          winner: sa > sb ? "A" : "B",
        };
      }
    });

    return { winsA, winsB, ties, biggest };
  }, [a, b]);

  /* ── Copy summary ── */
  const copySummary = useCallback(async () => {
    if (!a || !b) return;
    const isTie = a.score === b.score;
    const winner = isTie ? null : a.score > b.score ? a : b;
    const lines = [
      "HireIQ — Head-to-Head Comparison",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      `Candidate A: ${a.name} — ${a.score.toFixed(2)} (${a.label})`,
      `Candidate B: ${b.name} — ${b.score.toFixed(2)} (${b.label})`,
      "",
      `Competencies won: A ${analytics.winsA} · B ${analytics.winsB} · Tied ${analytics.ties}`,
      analytics.biggest.gap > 0
        ? `Biggest gap: ${analytics.biggest.label} (${analytics.biggest.winner} leads by ${analytics.biggest.gap.toFixed(1)})`
        : "",
      "",
      "── Per-Competency Breakdown ──",
      ...COMPETENCIES.map((c) => {
        const sa = a.scores?.[c.id] || 0;
        const sb = b.scores?.[c.id] || 0;
        return `${c.short}: A ${sa}/5 · B ${sb}/5`;
      }),
      "",
      isTie
        ? "Result: Tied — recommend team deliberation"
        : `Recommendation: ${winner.name} (+${Math.abs(a.score - b.score).toFixed(2)} advantage)`,
    ].filter(Boolean);
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  }, [a, b, analytics]);

  /* ── Export JSON ── */
  const exportJSON = useCallback(() => {
    if (!a || !b) return;
    const isTie = a.score === b.score;
    const winnerIdx = a.score > b.score ? 0 : 1;
    const payload = {
      generated: new Date().toISOString(),
      candidateA: {
        name: a.name,
        score: a.score,
        label: a.label,
        salary: a.salary,
        scores: a.scores,
      },
      candidateB: {
        name: b.name,
        score: b.score,
        label: b.label,
        salary: b.salary,
        scores: b.scores,
      },
      comparison: {
        winner: isTie ? null : winnerIdx === 0 ? "A" : "B",
        advantage: Math.abs(a.score - b.score),
        competenciesWon: {
          A: analytics.winsA,
          B: analytics.winsB,
          tied: analytics.ties,
        },
        biggestDifferentiator: analytics.biggest,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hireiq-comparison.json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [a, b, analytics]);

  if (!a || !b || !analytics) return null;

  const isTie = a.score === b.score;
  const winnerIdx = a.score > b.score ? 0 : 1;
  const winnerCand = winnerIdx === 0 ? a : b;
  const scoreGap = Math.abs(a.score - b.score);
  const winnerColor = COLORS[winnerIdx];

  /* ─────────────── RENDER ─────────────── */
  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Head-to-head candidate comparison"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        zIndex: 10000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
      }}
      onClick={onClose}
    >
      <motion.div
        ref={modalRef}
        initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.95, y: 20 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 16 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        onClick={(e) => e.stopPropagation()}
        style={{
          background: "var(--surface-glass-strong)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 16,
          padding: "1.5rem",
          width: "100%",
          maxWidth: 960,
          maxHeight: "90vh",
          overflowY: "auto",
          boxShadow: "0 24px 64px rgba(0, 0, 0, 0.55)",
        }}
      >
        {/* ── Header ── */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            marginBottom: "1.25rem",
            borderBottom: "1px solid var(--border-subtle)",
            paddingBottom: "0.9rem",
            flexWrap: "wrap",
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.75rem",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            <GitCompareArrows size={15} />
            <span>Head-to-Head Comparison</span>
          </div>

          <div style={{ display: "flex", gap: 6 }}>
            <button
              type="button"
              onClick={copySummary}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "var(--surface-glass)",
                border: "1px solid var(--border-subtle)",
                color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
                padding: "0.4rem 0.7rem",
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
              }}
              title="Salin ringkasan perbandingan"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? "Tersalin" : "Copy"}</span>
            </button>

            <button
              type="button"
              onClick={exportJSON}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "var(--surface-glass)",
                border: "1px solid var(--border-subtle)",
                color: "var(--n-ccc)",
                padding: "0.4rem 0.7rem",
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                fontSize: "0.7rem",
              }}
              title="Export JSON"
            >
              <FileJson size={12} />
              <span>JSON</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup perbandingan"
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "var(--surface-glass)",
                border: "1px solid var(--border-subtle)",
                color: "var(--n-ccc)",
                padding: "0.4rem 0.75rem",
                borderRadius: 8,
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
              }}
            >
              <X size={13} />
              <span>Close</span>
            </button>
          </div>
        </div>

        {/* ── Selector ── */}
        {candidates.length > 2 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "0.9rem",
              marginBottom: "1.25rem",
            }}
          >
            {[0, 1].map((slot) => (
              <div key={slot}>
                <label
                  htmlFor={`compare-slot-${slot}`}
                  style={{
                    display: "block",
                    color: "var(--n-888)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.65rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.08em",
                    marginBottom: "0.4rem",
                  }}
                >
                  {slot === 0 ? "Candidate A" : "Candidate B"}
                </label>
                <select
                  id={`compare-slot-${slot}`}
                  value={selected[slot]}
                  onChange={(e) => {
                    const next = [...selected];
                    next[slot] = parseInt(e.target.value, 10);
                    setSelected(next);
                  }}
                  className="pd-field"
                  style={{
                    color: COLORS[slot],
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.8rem",
                    width: "100%",
                    cursor: "pointer",
                  }}
                >
                  {candidates.map((c, i) => (
                    <option key={i} value={i}>
                      {c.name} ({c.score.toFixed(2)})
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* ── Score Cards ── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1rem",
            marginBottom: "1.25rem",
          }}
        >
          {[a, b].map((cand, idx) => (
            <div
              key={idx}
              className="pd-card"
              style={{
                borderColor: `color-mix(in srgb, ${COLORS[idx]} 35%, transparent)`,
                textAlign: "center",
              }}
            >
              <div
                style={{
                  color: COLORS[idx],
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.65rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  marginBottom: "0.4rem",
                }}
              >
                Candidate {idx === 0 ? "A" : "B"}
              </div>
              <div
                style={{
                  color: "var(--n-f0eae0)",
                  fontFamily: "var(--font-display)",
                  fontSize: "1.2rem",
                  fontWeight: 700,
                }}
              >
                {cand.name}
              </div>
              <div
                style={{
                  color: COLORS[idx],
                  fontFamily: "var(--font-display)",
                  fontSize: "2.4rem",
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  margin: "0.2rem 0 0.45rem",
                }}
              >
                {cand.score.toFixed(2)}
              </div>
              <span
                className="pd-badge"
                data-dot="false"
                style={{
                  background: `color-mix(in srgb, ${
                    cand.color || "var(--gold)"
                  } 14%, transparent)`,
                  border: `1px solid color-mix(in srgb, ${
                    cand.color || "var(--gold)"
                  } 35%, transparent)`,
                  color: cand.color || "var(--gold)",
                  fontSize: "0.68rem",
                }}
              >
                {cand.label}
              </span>
              <div
                style={{
                  color: "var(--n-888)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  marginTop: "0.6rem",
                }}
              >
                Salary: {formatIDR(cand.salary)}
              </div>
            </div>
          ))}
        </div>

        {/* ── Radar Chart ── */}
        <div
          className="pd-card"
          style={{ height: 320, marginBottom: "1.25rem", padding: "1rem" }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
              <PolarGrid stroke="var(--border-subtle)" />
              <PolarAngleAxis
                dataKey="subject"
                tick={{
                  fill: "var(--n-999)",
                  fontSize: 10,
                  fontFamily: "var(--font-mono)",
                }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 5]}
                tick={{ fill: "transparent" }}
                axisLine={false}
                tickLine={false}
              />
              <Radar
                name={sameLabel ? `${labelA} (A)` : labelA}
                dataKey="candA"
                stroke={COLORS[0]}
                fill={COLORS[0]}
                fillOpacity={0.25}
              />
              <Radar
                name={sameLabel ? `${labelB} (B)` : labelB}
                dataKey="candB"
                stroke={COLORS[1]}
                fill={COLORS[1]}
                fillOpacity={0.25}
              />
              <Legend
                wrapperStyle={{
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.74rem",
                }}
              />
              <Tooltip content={<CustomRadarTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* ── Competency Breakdown ── */}
        <div className="pd-card" style={{ marginBottom: "1.25rem" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
              color: "var(--gold)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.7rem",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              marginBottom: "1rem",
              paddingBottom: "0.5rem",
              borderBottom: "1px solid var(--border-subtle)",
              flexWrap: "wrap",
            }}
          >
            <span>Competency Breakdown</span>

            {/* Won counter */}
            <span
              style={{
                display: "inline-flex",
                gap: 10,
                fontFamily: "var(--font-mono)",
                fontSize: "0.66rem",
                fontWeight: 600,
                letterSpacing: "0.04em",
                textTransform: "none",
              }}
            >
              <span style={{ color: COLORS[0] }}>A: {analytics.winsA}</span>
              <span style={{ color: COLORS[1] }}>B: {analytics.winsB}</span>
              {analytics.ties > 0 && (
                <span style={{ color: "var(--n-888)" }}>
                  Tie: {analytics.ties}
                </span>
              )}
            </span>
          </div>

          <div style={{ display: "grid", gap: "0.9rem" }}>
            {COMPETENCIES.map((c) => {
              const scoreA = a.scores?.[c.id] || 0;
              const scoreB = b.scores?.[c.id] || 0;
              const winner = scoreA > scoreB ? 0 : scoreB > scoreA ? 1 : -1;
              const isBiggest = analytics.biggest.id === c.id;

              return (
                <div key={c.id}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginBottom: "0.35rem",
                      gap: 8,
                    }}
                  >
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                      <span
                        style={{
                          color: "var(--n-ccc)",
                          fontSize: "0.8rem",
                          fontWeight: 500,
                        }}
                      >
                        {c.short}
                      </span>
                      {isBiggest && (
                        <span
                          className="pd-badge"
                          data-dot="false"
                          data-tone="gold"
                          style={{
                            fontSize: "0.55rem",
                            padding: "1px 5px",
                            fontWeight: 600,
                          }}
                        >
                          <Sparkles size={9} /> Big gap
                        </span>
                      )}
                    </div>
                    {winner !== -1 && (
                      <span
                        style={{
                          color: COLORS[winner],
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.66rem",
                          fontWeight: 600,
                        }}
                      >
                        {winner === 0 ? labelA : labelB} leads
                      </span>
                    )}
                  </div>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: "1fr 1fr",
                      gap: "0.5rem",
                    }}
                  >
                    {[scoreA, scoreB].map((sc, idx) => (
                      <div key={idx}>
                        <div
                          style={{
                            height: 6,
                            background: "var(--surface-glass)",
                            borderRadius: 99,
                            overflow: "hidden",
                            border: "1px solid var(--border-subtle)",
                          }}
                        >
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${(sc / 5) * 100}%` }}
                            transition={{
                              duration: reduce ? 0 : 0.6,
                              delay: reduce ? 0 : 0.08,
                            }}
                            style={{
                              height: "100%",
                              background: COLORS[idx],
                              opacity:
                                winner === idx || winner === -1 ? 1 : 0.45,
                              borderRadius: 99,
                            }}
                          />
                        </div>
                        <span
                          style={{
                            display: "inline-block",
                            color: COLORS[idx],
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.66rem",
                            marginTop: 3,
                            fontVariantNumeric: "tabular-nums",
                          }}
                        >
                          {sc}/5
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── Winner Declaration ── */}
        <div
          className="pd-card"
          style={{
            background: isTie
              ? "var(--surface-glass)"
              : winnerIdx === 0
                ? "var(--gold-soft)"
                : "var(--info-bg)",
            borderColor: isTie
              ? "var(--border-subtle)"
              : winnerIdx === 0
                ? "var(--gold-border)"
                : "var(--info-bd)",
            textAlign: "center",
          }}
        >
          {isTie ? (
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                color: "var(--n-ccc)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.82rem",
              }}
            >
              <Scale size={16} />
              <span>Tied Score — Recommend team deliberation</span>
            </div>
          ) : (
            <>
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  color: "var(--n-999)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.66rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.1em",
                  marginBottom: "0.35rem",
                }}
              >
                <Trophy size={13} style={{ color: winnerColor }} />
                <span>Recommended Candidate</span>
              </div>
              <div
                style={{
                  color: winnerColor,
                  fontFamily: "var(--font-display)",
                  fontSize: "1.6rem",
                  fontWeight: 700,
                }}
              >
                {winnerCand.name}
              </div>
              <div
                style={{
                  color: "var(--n-999)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.72rem",
                  marginTop: "0.25rem",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                +{scoreGap.toFixed(2)} point advantage
              </div>

              {/* Visual gap bar */}
              <div
                style={{
                  maxWidth: 420,
                  margin: "1rem auto 0",
                  display: "grid",
                  gridTemplateColumns: "1fr auto 1fr",
                  gap: 8,
                  alignItems: "center",
                }}
              >
                <div style={{ textAlign: "right" }}>
                  <div
                    style={{
                      color: COLORS[0],
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.68rem",
                      fontWeight: 600,
                      marginBottom: 3,
                    }}
                  >
                    {labelA}
                  </div>
                  <div
                    style={{
                      height: 8,
                      background: "var(--surface-glass)",
                      borderRadius: 99,
                      overflow: "hidden",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${(a.score / Math.max(a.score, b.score)) * 100}%`,
                      }}
                      transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.1 }}
                      style={{
                        height: "100%",
                        background: COLORS[0],
                        marginLeft: "auto",
                        opacity: winnerIdx === 0 ? 1 : 0.55,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      color: COLORS[0],
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      marginTop: 3,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {a.score.toFixed(2)}
                  </div>
                </div>

                <ArrowRight
                  size={14}
                  style={{ color: "var(--n-888)", marginTop: 4 }}
                />

                <div style={{ textAlign: "left" }}>
                  <div
                    style={{
                      color: COLORS[1],
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.68rem",
                      fontWeight: 600,
                      marginBottom: 3,
                    }}
                  >
                    {labelB}
                  </div>
                  <div
                    style={{
                      height: 8,
                      background: "var(--surface-glass)",
                      borderRadius: 99,
                      overflow: "hidden",
                      border: "1px solid var(--border-subtle)",
                    }}
                  >
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{
                        width: `${(b.score / Math.max(a.score, b.score)) * 100}%`,
                      }}
                      transition={{ duration: reduce ? 0 : 0.7, delay: reduce ? 0 : 0.1 }}
                      style={{
                        height: "100%",
                        background: COLORS[1],
                        opacity: winnerIdx === 1 ? 1 : 0.55,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      color: COLORS[1],
                      fontFamily: "var(--font-mono)",
                      fontSize: "0.72rem",
                      fontWeight: 700,
                      marginTop: 3,
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {b.score.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Big differentiator summary */}
              {analytics.biggest.gap > 0 && (
                <div
                  style={{
                    marginTop: "1rem",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "0.35rem 0.8rem",
                    borderRadius: 99,
                    background: "var(--surface-glass)",
                    border: "1px solid var(--border-subtle)",
                    color: "var(--n-ccc)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.68rem",
                  }}
                >
                  <TrendingUp size={11} style={{ color: "var(--gold)" }} />
                  <span>
                    Biggest gap: <strong>{analytics.biggest.label}</strong> (
                    {analytics.biggest.winner} +{analytics.biggest.gap.toFixed(1)})
                  </span>
                </div>
              )}
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
