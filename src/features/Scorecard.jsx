import { aiFetch } from "../enhance/ai.js";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { COMPETENCIES } from "../data.js";
import { getDecision } from "./getDecision.jsx";
import { ShareScorecardButton } from "./ShareScorecardButton.jsx";

// ── SCORECARD ──
export function Scorecard() {
  const [candidate, setCandidate] = useState("");
  const [university, setUniversity] = useState("");
  const [company, setCompany] = useState("");
  const [interviewer, setInterviewer] = useState("");
  const [round, setRound] = useState("Round 1 — Initial Screening");
  const [scores, setScores] = useState({});
  const [notes, setNotes] = useState({});
  const [isBlindMode, setIsBlindMode] = useState(false); 

  // Stage-Gate Logic: Matikan Blind Mode otomatis kalau bukan Round 1
  useEffect(() => {
    if (round !== "Round 1 — Initial Screening") {
      setIsBlindMode(false);
    }
  }, [round]);
  
  const decision = getDecision(scores);
  const allFilled = COMPETENCIES.every(c => scores[c.id] !== undefined);
  const handlePrint = () => window.print();
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summary, setSummary] = useState("");

  const generateSummary = async () => {
    const filledNotes = COMPETENCIES
      .filter(c => notes[c.id] && notes[c.id].trim())
      .map(c => `${c.label} (Score: ${scores[c.id] || 0}/5): ${notes[c.id]}`)
      .join("\n");

    if (!filledNotes) {
      setSummary("⚠️ No notes found. Add notes using the 📝 button on each competency first.");
      return;
    }

    setSummaryLoading(true);
    setSummary("");

    try {
      const response = await aiFetch("/api/claude", {
  method: "POST",
  headers: { 
    "Content-Type": "application/json",
  },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{
            role: "user",
            content: `You are an HR professional. Based on these interview notes, write a concise 3-paragraph candidate summary suitable for a hiring committee email. Be professional, specific, and objective. Candidate: ${candidate || "Anonymous"}. Round: ${round}.\n\nNotes:\n${filledNotes}\n\nWrite the summary in English, professional tone, max 150 words total.`
          }]
        })
      });
      const data = await response.json();
      setSummary(data.content?.[0]?.text || "Failed to generate summary.");
    } catch (e) {
      setSummary("Error generating summary. Please try again.");
    }
    setSummaryLoading(false);
  };

  // Structured Rubric Intelligence (Dari PDF Interview Scoring Rubric)
  const getRubricText = (compId, score) => {
    if (!score) return "Select a score to view rubric criteria.";
    if (score >= 4) {
      const texts = {
        analytics: "Builds custom reports, understands multi-touch attribution.",
        paid: "Manages large budgets efficiently, optimizes ROAS/CAC.",
        seo: "Deep technical SEO & content architecture knowledge.",
        copy: "Drives conversions, adapts brand voice perfectly.",
        abtesting: "Uses statistical significance and clear hypothesis.",
        email: "Designs complex automations, maintains high deliverability.",
        social: "Focuses on community building and viral mechanics.",
        pm: "Flawless execution, Agile/Scrum methodology mastery."
      };
      return <span style={{color: "#74C476"}}>✅ <strong>Green Flag:</strong> {texts[compId] || "Nilai berdasarkan contoh nyata yang disampaikan kandidat."}</span>;
    } else if (score === 3) {
       return <span style={{color: "#E8C35A"}}>⚖️ <strong>Standard:</strong> Meets baseline expectations. Needs guidance for complex strategy.</span>;
    } else {
      const texts = {
        analytics: "Only tracks vanity metrics (likes, pageviews).",
        paid: "Wastes budget, poor targeting, relies on broad match.",
        seo: "Keyword stuffing, ignores technical & off-page SEO.",
        copy: "Generic AI-like text, poor grammar, no brand alignment.",
        abtesting: "Tests randomly without hypothesis or statistical rigor.",
        email: "Spammy tactics, ignores list segmentation.",
        social: "Only posts updates, lacks engagement/community strategy.",
        pm: "Misses deadlines consistently, poor team communication."
      };
      return <span style={{color: "#E8835A"}}>⚠️ <strong>Red Flag:</strong> {texts[compId] || "Contoh kurang jelas atau tidak relevan."}</span>;
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}
      style={{ maxWidth: 900, margin: "0 auto" }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "0.5rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <p style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Module 04 — Interview Evaluation</p>
          <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.6rem, 4vw, 2.5rem)", color: "var(--n-f0eae0)", fontWeight: 700, margin: "0 0 1rem" }}>Structured Scorecard</h2>
        </div>
        
        {/* Tombol Blind Mode (Bisa Disable) */}
        <button 
          onClick={() => setIsBlindMode(!isBlindMode)} 
          disabled={round !== "Round 1 — Initial Screening"}
          style={{
            background: isBlindMode ? "#74C476" : "var(--n-111)", border: `1px solid ${isBlindMode ? "#74C476" : "var(--n-2a2a2a)"}`,
            color: isBlindMode ? "#0D0D0D" : "var(--n-888)", padding: "0.6rem 1rem", borderRadius: 6,
            fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", fontWeight: 700, 
            cursor: round !== "Round 1 — Initial Screening" ? "not-allowed" : "pointer",
            marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem", transition: "all 0.3s",
            opacity: round !== "Round 1 — Initial Screening" ? 0.4 : 1
          }}>
          {isBlindMode ? "👁️‍🗨️ BLIND MODE: ACTIVE" : "👁️ BLIND MODE: OFF"}
        </button>
      </div>
      
      {round !== "Round 1 — Initial Screening" && (
        <div style={{ color: "#E8835A", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textAlign: "right", marginTop: "-1.5rem", marginBottom: "1.5rem" }}>
          *Blind mode is disabled for advanced interview rounds.
        </div>
      )}

      {/* Grid Profil Kandidat dengan Fitur Redaction */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: "1rem", marginBottom: "2rem", background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
        
        {/* Nama */}
        <div>
          <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.4rem" }}>Candidate Name</label>
          <input 
            value={isBlindMode && candidate ? `ID: #${(candidate.length * 84).toString().padStart(4, '0')}` : candidate} 
            onChange={e => setCandidate(e.target.value)} placeholder="Full Name" disabled={isBlindMode}
            style={{ 
              background: isBlindMode && candidate ? "var(--n-0a1a0a)" : "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, 
              color: isBlindMode && candidate ? "#74C476" : "var(--n-f0eae0)", padding: "0.65rem 0.9rem", fontFamily: "'DM Mono', monospace", 
              fontSize: "0.8rem", width: "100%", boxSizing: "border-box", transition: "all 0.3s"
            }} 
          />
        </div>

        {/* Kampus */}
        <div>
          <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.4rem" }}>University</label>
          <input 
            value={isBlindMode && university ? `[UNIVERSITY TIER ${university.length % 3 + 1}]` : university} 
            onChange={e => setUniversity(e.target.value)} placeholder="e.g. ITB / UI" disabled={isBlindMode}
            style={{ 
              background: isBlindMode && university ? "var(--n-0a1a0a)" : "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, 
              color: isBlindMode && university ? "#74C476" : "var(--n-f0eae0)", padding: "0.65rem 0.9rem", fontFamily: "'DM Mono', monospace", 
              fontSize: "0.8rem", width: "100%", boxSizing: "border-box", transition: "all 0.3s"
            }} 
          />
        </div>

        {/* Perusahaan Lama */}
        <div>
          <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.4rem" }}>Prev. Company</label>
          <input 
            value={isBlindMode && company ? `[REDACTED EMPLOYER]` : company} 
            onChange={e => setCompany(e.target.value)} placeholder="e.g. Gojek / Shopee" disabled={isBlindMode}
            style={{ 
              background: isBlindMode && company ? "var(--n-0a1a0a)" : "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, 
              color: isBlindMode && company ? "#74C476" : "var(--n-f0eae0)", padding: "0.65rem 0.9rem", fontFamily: "'DM Mono', monospace", 
              fontSize: "0.8rem", width: "100%", boxSizing: "border-box", transition: "all 0.3s"
            }} 
          />
        </div>

        {/* Interviewer */}
        <div>
          <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.4rem" }}>Interviewer</label>
          <input value={interviewer} onChange={e => setInterviewer(e.target.value)} placeholder="Your Name"
            style={{ background: "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--n-f0eae0)", padding: "0.65rem 0.9rem", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", width: "100%", boxSizing: "border-box" }} />
        </div>

        {/* Round Dropdown */}
        <div>
          <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.4rem" }}>Stage Gate</label>
          <select value={round} onChange={e => setRound(e.target.value)}
            style={{ background: "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--gold)", padding: "0.65rem 0.9rem", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", width: "100%", boxSizing: "border-box", fontWeight: "bold" }}>
            <option>Round 1 — Initial Screening</option>
            <option>Round 2 — Case Study Assessment</option>
            <option>Round 3 — Team & Culture Interview</option>
          </select>
        </div>
      </div>

      {/* Grid Competencies dengan Rubrik Otomatis */}
      <div style={{ display: "grid", gap: "0.75rem", marginBottom: "2rem" }}>
        {COMPETENCIES.map(c => (
          <motion.div whileHover={{ scale: 1.01 }} key={c.id} style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 6, padding: "1.25rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <span>{c.icon}</span>
                <div>
                  <div style={{ color: "var(--n-ddd)", fontSize: "0.85rem", fontWeight: 500 }}>{c.short}</div>
                  {c.critical && <span style={{ color: "#E8835A", fontFamily: "'DM Mono', monospace", fontSize: "0.6rem" }}>● CRITICAL HURDLE</span>}
                </div>
              </div>
              <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                {[1, 2, 3, 4, 5].map(n => (
                  <button key={n} onClick={() => setScores(s => ({ ...s, [c.id]: n }))} style={{
                    width: 34, height: 34, borderRadius: 4,
                    background: scores[c.id] >= n ? c.color : "var(--n-1a1a1a)",
                    border: `1px solid ${scores[c.id] >= n ? c.color : "var(--n-2e2e2e)"}`,
                    color: scores[c.id] >= n ? "#0D0D0D" : "var(--n-555)",
                    fontFamily: "'DM Mono', monospace", fontWeight: 700, fontSize: "0.8rem", cursor: "pointer", transition: "all 0.2s"
                  }}>{n}</button>
                ))}
                <button onClick={() => setNotes(n => ({ ...n, [c.id]: n[c.id] !== undefined ? undefined : "" }))}
                  style={{ background: "transparent", border: "1px solid var(--n-2e2e2e)", borderRadius: 4, color: "var(--n-555)", width: 34, height: 34, cursor: "pointer", fontSize: "0.85rem", marginLeft: "0.5rem" }}>
                  📝
                </button>
              </div>
            </div>
            
            {/* Rubric Intelligence Box */}
            <div style={{ background: "var(--n-0a0a0a)", borderLeft: `2px solid ${scores[c.id] >= 4 ? "#74C476" : scores[c.id] === 3 ? "#E8C35A" : scores[c.id] ? "#E8835A" : "var(--n-333)"}`, padding: "0.6rem 0.8rem", fontSize: "0.75rem", fontFamily: "'DM Mono', monospace", color: "var(--n-888)", marginBottom: notes[c.id] !== undefined ? "0.75rem" : 0 }}>
              {getRubricText(c.id, scores[c.id])}
            </div>

            {notes[c.id] !== undefined && (
              <textarea value={notes[c.id]} onChange={e => setNotes(n => ({ ...n, [c.id]: e.target.value }))}
                placeholder="Observed behaviors / specific evidence supporting this score..."
                style={{ background: "var(--n-0d0d0d)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--n-aaa)", padding: "0.75rem", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", width: "100%", boxSizing: "border-box", resize: "vertical", minHeight: 60 }} />
            )}
          </motion.div>
        ))}
      </div>

      {/* Hasil Keputusan */}
      {allFilled && (
        <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} style={{ background: "var(--n-111)", border: `2px solid ${decision.color}`, borderRadius: 8, padding: "1.5rem", marginBottom: "1.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.12em", textTransform: "uppercase" }}>Final Assessment Result</div>
              <div style={{ color: "var(--n-f0eae0)", fontFamily: "'Playfair Display', serif", fontSize: "1.2rem", marginTop: "0.25rem", color: isBlindMode && candidate ? "#74C476" : "var(--n-f0eae0)", transition: "color 0.3s" }}>
                {isBlindMode && candidate ? `ID: #${(candidate.length * 84).toString().padStart(4, '0')}` : (candidate || "Anonymous Candidate")} 
                <span style={{ fontSize: "0.8rem", color: "var(--n-888)", display: "block", fontFamily: "'DM Mono', monospace", marginTop: "0.2rem" }}>{round}</span>
              </div>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ color: decision.color, fontFamily: "'Playfair Display', serif", fontSize: "2.8rem", fontWeight: 700 }}>{decision.score.toFixed(2)}</div>
              <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>weighted avg / 5.00</div>
            </div>
            <div style={{ background: `${decision.color}22`, border: `1px solid ${decision.color}`, borderRadius: 4, padding: "0.75rem 1.25rem", color: decision.color, fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", fontWeight: 700, textAlign: "center", maxWidth: 220 }}>
              {decision.label}
            </div>
          </div>
          {interviewer && <div style={{ marginTop: "1rem", borderTop: "1px solid var(--n-222)", paddingTop: "1rem", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase" }}>Evaluated by: {interviewer} · Date: {new Date().toLocaleDateString()}</div>}
        </motion.div>
      )}

{/* B6: Share Scorecard */}
      {allFilled && (
        <ShareScorecardButton
          candidate={candidate}
          round={round}
          scores={scores}
          decision={decision}
          interviewer={interviewer}
        />
      )}
      
      {/* B4: Smart Notes Summary */}
      <div style={{ background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem", marginBottom: "1rem" }}>
        <div style={{ color: "#9B8EC4", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
          [ AI NOTES SUMMARIZER ]
        </div>
        <p style={{ color: "var(--n-666)", fontSize: "0.8rem", marginBottom: "1rem" }}>
          Add notes via 📝 on each competency above, then generate a committee-ready summary.
        </p>
        <button
          onClick={generateSummary}
          disabled={summaryLoading}
          style={{ background: summaryLoading ? "var(--n-1a1a1a)" : "#9B8EC4", border: "none", color: summaryLoading ? "var(--n-555)" : "#0D0D0D", padding: "0.75rem 1.5rem", borderRadius: 4, cursor: summaryLoading ? "not-allowed" : "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", marginBottom: "1rem", width: "100%" }}
        >
          {summaryLoading ? "⏳ Generating Summary..." : "✨ Generate AI Committee Summary"}
        </button>
        {summary && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            style={{ background: "var(--n-111)", border: "1px solid #9B8EC444", borderRadius: 6, padding: "1.25rem" }}>
            <div style={{ color: "var(--n-aaa)", fontSize: "0.85rem", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: "1rem" }}>{summary}</div>
            <button
              onClick={() => { navigator.clipboard.writeText(summary); }}
              style={{ background: "transparent", border: "1px solid #9B8EC4", color: "#9B8EC4", padding: "0.5rem 1rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem" }}
            >
              📋 Copy to Clipboard
            </button>
          </motion.div>
        )}
      </div>
      
      <button onClick={handlePrint} style={{
        background: "var(--n-1a1a1a)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, width: "100%",
        color: "var(--n-888)", padding: "1rem", fontFamily: "'DM Mono', monospace",
        fontSize: "0.75rem", letterSpacing: "0.08em", textTransform: "uppercase",
        cursor: "pointer", fontWeight: "bold", transition: "background 0.3s"
      }} onMouseOver={(e) => e.target.style.background = "var(--n-2a2a2a)"} onMouseOut={(e) => e.target.style.background = "var(--n-1a1a1a)"}>
        ⬡ Print / Export Scorecard
      </button>
    </motion.div>
  );
}
