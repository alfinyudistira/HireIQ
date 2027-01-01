import { useState } from "react";
import { motion } from "framer-motion";
import { Tooltip, Legend, ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import { COMPETENCIES } from "../data.js";

// ── CANDIDATE COMPARISON MODAL ──
export function ComparisonModal({ candidates, onClose }) {
  const [selected, setSelected] = useState([0, 1]);

  const a = candidates[selected[0]];
  const b = candidates[selected[1]];

  if (!a || !b) return null;

  const radarData = COMPETENCIES.map(c => ({
    subject: c.short,
    [a.name.split(" ")[0]]: a.scores[c.id] || 0,
    [b.name.split(" ")[0]]: b.scores[c.id] || 0,
    fullMark: 5,
  }));

  const COLORS = ["#C8A97E", "#6BAED6"];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.85)", zIndex: 10000, display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 30 }}
        onClick={e => e.stopPropagation()}
        style={{ background: "var(--n-0d0d0d)", border: "1px solid var(--n-2a2a2a)", borderRadius: 12, padding: "2rem", width: "100%", maxWidth: 900, maxHeight: "90vh", overflowY: "auto" }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "1rem" }}>
          <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            [ HEAD-TO-HEAD COMPARISON ]
          </div>
          <button onClick={onClose} style={{ background: "transparent", border: "1px solid var(--n-333)", color: "var(--n-666)", padding: "0.4rem 0.8rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem" }}>✕ Close</button>
        </div>

        {/* Selector */}
        {candidates.length > 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
            {[0, 1].map(slot => (
              <div key={slot}>
                <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>
                  {slot === 0 ? "Candidate A" : "Candidate B"}
                </div>
                <select
                  value={selected[slot]}
                  onChange={e => {
                    const next = [...selected];
                    next[slot] = parseInt(e.target.value);
                    setSelected(next);
                  }}
                  style={{ background: "var(--n-111)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: COLORS[slot], padding: "0.6rem", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", width: "100%", cursor: "pointer" }}
                >
                  {candidates.map((c, i) => (
                    <option key={i} value={i}>{c.name} ({c.score.toFixed(2)})</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        )}

        {/* Score Cards */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem", marginBottom: "1.5rem" }}>
          {[a, b].map((cand, idx) => (
            <div key={idx} style={{ background: "var(--n-111)", border: `2px solid ${COLORS[idx]}33`, borderRadius: 8, padding: "1.25rem", textAlign: "center" }}>
              <div style={{ color: COLORS[idx], fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>
                Candidate {idx === 0 ? "A" : "B"}
              </div>
              <div style={{ color: "var(--n-f0eae0)", fontFamily: "'Playfair Display', serif", fontSize: "1.2rem", fontWeight: 700 }}>{cand.name}</div>
              <div style={{ color: COLORS[idx], fontFamily: "'Playfair Display', serif", fontSize: "2.5rem", fontWeight: 700 }}>{cand.score.toFixed(2)}</div>
              <div style={{ background: `${cand.color}20`, border: `1px solid ${cand.color}40`, color: cand.color, padding: "0.3rem 0.6rem", borderRadius: 3, fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", display: "inline-block" }}>
                {cand.label}
              </div>
              <div style={{ color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", marginTop: "0.5rem" }}>
                Salary: {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(cand.salary)}
              </div>
            </div>
          ))}
        </div>

        {/* Radar Chart */}
        <div style={{ height: 320, marginBottom: "1.5rem", background: "var(--n-111)", borderRadius: 8, padding: "1rem", border: "1px solid var(--n-1e1e1e)" }}>
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
              <PolarGrid stroke="var(--n-222)" />
              <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--n-666)', fontSize: 9, fontFamily: "'DM Mono', monospace" }} />
              <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: 'transparent' }} axisLine={false} tickLine={false} />
              <Radar name={a.name.split(" ")[0]} dataKey={a.name.split(" ")[0]} stroke={COLORS[0]} fill={COLORS[0]} fillOpacity={0.25} />
              <Radar name={b.name.split(" ")[0]} dataKey={b.name.split(" ")[0]} stroke={COLORS[1]} fill={COLORS[1]} fillOpacity={0.25} />
              <Legend wrapperStyle={{ fontFamily: "'DM Mono', monospace", fontSize: "0.72rem" }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--n-0d0d0d)', border: '1px solid var(--n-333)', borderRadius: 8, fontFamily: "'DM Mono', monospace", fontSize: '0.75rem' }} />
            </RadarChart>
          </ResponsiveContainer>
        </div>

        {/* Competency by Competency Breakdown */}
        <div style={{ background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
          <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "1rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
            [ COMPETENCY BREAKDOWN ]
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
            {COMPETENCIES.map(c => {
              const scoreA = a.scores[c.id] || 0;
              const scoreB = b.scores[c.id] || 0;
              const winner = scoreA > scoreB ? 0 : scoreB > scoreA ? 1 : -1;
              return (
                <div key={c.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.3rem" }}>
                    <span style={{ color: "var(--n-888)", fontSize: "0.75rem" }}>{c.icon} {c.short}</span>
                    {winner !== -1 && (
                      <span style={{ color: COLORS[winner], fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>
                        {winner === 0 ? a.name.split(" ")[0] : b.name.split(" ")[0]} wins
                      </span>
                    )}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem" }}>
                    {[scoreA, scoreB].map((sc, idx) => (
                      <div key={idx} style={{ height: 6, background: "var(--n-1a1a1a)", borderRadius: 3, overflow: "hidden" }}>
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(sc / 5) * 100}%` }}
                          transition={{ duration: 0.8, delay: 0.1 }}
                          style={{ height: "100%", background: winner === idx ? COLORS[idx] : `${COLORS[idx]}66`, borderRadius: 3 }}
                        />
                      </div>
                    ))}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.5rem", marginTop: "0.2rem" }}>
                    {[scoreA, scoreB].map((sc, idx) => (
                      <span key={idx} style={{ color: COLORS[idx], fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>{sc}/5</span>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Winner Declaration */}
        <div style={{ marginTop: "1.5rem", background: a.score > b.score ? "var(--n-0f1a0f)" : b.score > a.score ? "var(--n-0a1020)" : "var(--n-111)", border: `1px solid ${a.score > b.score ? "#74C476" : b.score > a.score ? "#6BAED6" : "var(--n-333)"}33`, borderRadius: 8, padding: "1.25rem", textAlign: "center" }}>
          {a.score === b.score ? (
            <div style={{ color: "var(--n-888)", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem" }}>⚖️ Tied Score — Recommend team deliberation</div>
          ) : (
            <>
              <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase", marginBottom: "0.3rem" }}>Recommended Candidate</div>
              <div style={{ color: a.score > b.score ? COLORS[0] : COLORS[1], fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", fontWeight: 700 }}>
                {a.score > b.score ? a.name : b.name}
              </div>
              <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", marginTop: "0.25rem" }}>
                +{Math.abs(a.score - b.score).toFixed(2)} point advantage
              </div>
            </>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
