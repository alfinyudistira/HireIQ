import { aiFetch } from "../enhance/ai.js";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import {
  Eye, EyeOff, FileText, CheckCircle2, AlertTriangle,
  Scale, Sparkles, Copy, Check, Printer, Loader2,
} from "lucide-react";
import { COMPETENCIES } from "../data.js";
import { getDecision } from "./getDecision.jsx";
import { ShareScorecardButton } from "./ShareScorecardButton.jsx";

export function Scorecard() {
  const [candidate, setCandidate] = useState("");
  const [university, setUniversity] = useState("");
  const [company, setCompany] = useState("");
  const [interviewer, setInterviewer] = useState("");
  const [round, setRound] = useState("Round 1 — Initial Screening");
  const [scores, setScores] = useState({});
  const [notes, setNotes] = useState({});
  const [isBlindMode, setIsBlindMode] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const [copied, setCopied] = useState(false);

  const isRound1 = round === "Round 1 — Initial Screening";

  useEffect(() => {
    if (!isRound1) setIsBlindMode(false);
  }, [isRound1]);

  const decision = getDecision(scores);
  const allFilled = COMPETENCIES.every((c) => scores[c.id] !== undefined);
  const filledCount = COMPETENCIES.filter((c) => scores[c.id] !== undefined).length;
  const handlePrint = () => window.print();

  const generateSummary = async () => {
    const filledNotes = COMPETENCIES
      .filter((c) => notes[c.id] && notes[c.id].trim())
      .map((c) => `${c.label} (Score: ${scores[c.id] || 0}/5): ${notes[c.id]}`)
      .join("\n");

    if (!filledNotes) {
      setSummary("No notes found. Add notes using the notes icon on each competency first.");
      return;
    }

    setSummaryLoading(true);
    setSummary("");

    try {
      const response = await aiFetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
            {
              role: "user",
              content: `You are an HR professional. Based on these interview notes, write a concise 3-paragraph candidate summary suitable for a hiring committee email. Be professional, specific, and objective. Candidate: ${candidate || "Anonymous"}. Round: ${round}.\n\nNotes:\n${filledNotes}\n\nWrite the summary in English, professional tone, max 150 words total.`,
            },
          ],
        }),
      });
      const data = await response.json();
      setSummary(data.content?.[0]?.text || "Failed to generate summary.");
    } catch {
      setSummary("Error generating summary. Please try again.");
    }
    setSummaryLoading(false);
  };

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  const getRubric = (compId, score) => {
    if (!score) {
      return { color: "var(--n-999)", Icon: null, label: "", text: "Select a score (1–5) to view rubric criteria." };
    }
    if (score >= 4) {
      const texts = {
        analytics: "Builds custom reports, understands multi-touch attribution.",
        paid: "Manages large budgets efficiently, optimizes ROAS/CAC.",
        seo: "Deep technical SEO & content architecture knowledge.",
        copy: "Drives conversions, adapts brand voice perfectly.",
        abtesting: "Uses statistical significance and clear hypothesis.",
        email: "Designs complex automations, maintains high deliverability.",
        social: "Focuses on community building and viral mechanics.",
        pm: "Flawless execution, Agile/Scrum methodology mastery.",
      };
      return {
        color: "var(--ok-fg)",
        Icon: CheckCircle2,
        label: "Green Flag:",
        text: texts[compId] || "Score based on concrete evidence shared by the candidate.",
      };
    }
    if (score === 3) {
      return {
        color: "var(--gold)",
        Icon: Scale,
        label: "Standard:",
        text: "Meets baseline expectations. Needs guidance for complex strategy.",
      };
    }
    const redTexts = {
      analytics: "Only tracks vanity metrics (likes, pageviews).",
      paid: "Wastes budget, poor targeting, relies on broad match.",
      seo: "Keyword stuffing, ignores technical & off-page SEO.",
      copy: "Generic text, poor grammar, no brand alignment.",
      abtesting: "Tests randomly without hypothesis or statistical rigor.",
      email: "Spammy tactics, ignores list segmentation.",
      social: "Only posts updates, lacks engagement/community strategy.",
      pm: "Misses deadlines consistently, poor team communication.",
    };
    return {
      color: "var(--warn-fg)",
      Icon: AlertTriangle,
      label: "Red Flag:",
      text: redTexts[compId] || "Examples were unclear or not relevant.",
    };
  };

  const blindId = candidate ? `ID: #${(candidate.length * 84).toString().padStart(4, "0")}` : "";
  const inputStyle = (redacted) => ({
    background: redacted ? "var(--ok-bg)" : "var(--n-0d0d0d)",
    border: `1px solid ${redacted ? "var(--ok-bd)" : "var(--border-subtle)"}`,
    borderRadius: 10,
    color: redacted ? "var(--ok-fg)" : "var(--n-f0eae0)",
    padding: "0.68rem 0.9rem",
    fontFamily: "var(--font-sans)",
    fontSize: "0.84rem",
    width: "100%",
    transition: "all 0.25s ease",
  });

  const iconRow = { display: "inline-flex", alignItems: "center", gap: 6 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 920, margin: "0 auto" }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "1rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <p style={{ color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.7rem", letterSpacing: "0.14em", textTransform: "uppercase", marginBottom: "0.4rem", fontWeight: 600 }}>
            Module 04 — Interview Evaluation
          </p>
          <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.7rem, 4vw, 2.5rem)", color: "var(--n-f0eae0)", fontWeight: 600, letterSpacing: "-0.02em", margin: 0 }}>
            Structured Scorecard
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsBlindMode((v) => !v)}
          disabled={!isRound1}
          style={{
            ...iconRow,
            background: isBlindMode ? "var(--ok-bg)" : "var(--surface-elevated)",
            border: `1px solid ${isBlindMode ? "var(--ok-bd)" : "var(--border-subtle)"}`,
            color: isBlindMode ? "var(--ok-fg)" : "var(--n-aaa)",
            padding: "0.62rem 1rem",
            borderRadius: 11,
            fontFamily: "var(--font-sans)",
            fontSize: "0.8rem",
            fontWeight: 600,
            cursor: !isRound1 ? "not-allowed" : "pointer",
            opacity: !isRound1 ? 0.45 : 1,
          }}
        >
          {isBlindMode ? <EyeOff size={15} /> : <Eye size={15} />}
          <span>{isBlindMode ? "Blind Mode: Active" : "Blind Mode: Off"}</span>
        </button>
      </div>

      {!isRound1 && (
        <p style={{ color: "var(--warn-fg)", fontFamily: "var(--font-mono)", fontSize: "0.7rem", textAlign: "right", marginTop: -4, marginBottom: "1rem" }}>
          *Blind mode is disabled for advanced interview rounds.
        </p>
      )}

      {/* Candidate Profile Card */}
      <div
        className="pd-card"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        <div className="pd-field">
          <label style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Candidate Name
          </label>
          <input
            value={isBlindMode && candidate ? blindId : candidate}
            onChange={(e) => setCandidate(e.target.value)}
            placeholder="Full Name"
            disabled={isBlindMode}
            style={inputStyle(isBlindMode && candidate)}
          />
        </div>

        <div className="pd-field">
          <label style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            University
          </label>
          <input
            value={isBlindMode && university ? `[UNIVERSITY TIER ${(university.length % 3) + 1}]` : university}
            onChange={(e) => setUniversity(e.target.value)}
            placeholder="e.g. ITB / UI"
            disabled={isBlindMode}
            style={inputStyle(isBlindMode && university)}
          />
        </div>

        <div className="pd-field">
          <label style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Prev. Company
          </label>
          <input
            value={isBlindMode && company ? "[REDACTED EMPLOYER]" : company}
            onChange={(e) => setCompany(e.target.value)}
            placeholder="e.g. Gojek / Shopee"
            disabled={isBlindMode}
            style={inputStyle(isBlindMode && company)}
          />
        </div>

        <div className="pd-field">
          <label style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Interviewer
          </label>
          <input
            value={interviewer}
            onChange={(e) => setInterviewer(e.target.value)}
            placeholder="Your Name"
            style={inputStyle(false)}
          />
        </div>

        <div className="pd-field">
          <label style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>
            Stage Gate
          </label>
          <select
            value={round}
            onChange={(e) => setRound(e.target.value)}
            style={{ ...inputStyle(false), color: "var(--gold)", fontWeight: 600 }}
          >
            <option>Round 1 — Initial Screening</option>
            <option>Round 2 — Case Study Assessment</option>
            <option>Round 3 — Team &amp; Culture Interview</option>
          </select>
        </div>
      </div>

      {/* Progress Strip */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: "0.85rem" }}>
        <span style={{ fontSize: "0.78rem", color: "var(--n-999)" }}>
          Score each competency from 1 to 5
        </span>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="pd-progress" style={{ width: 90 }}>
            <span style={{ width: `${(filledCount / COMPETENCIES.length) * 100}%`, background: allFilled ? "var(--ok-fg)" : undefined }} />
          </div>
          <span className="pd-badge" data-dot="false" data-tone={allFilled ? "success" : "gold"}>
            {filledCount}/{COMPETENCIES.length}
          </span>
        </div>
      </div>

      {/* Competencies Rubric Grid */}
      <div style={{ display: "grid", gap: "0.85rem", marginBottom: "1.75rem" }}>
        {COMPETENCIES.map((c) => {
          const score = scores[c.id];
          const rubric = getRubric(c.id, score);
          const RubricIcon = rubric.Icon;
          const noteOpen = notes[c.id] !== undefined;

          return (
            <div key={c.id} className="pd-card" style={{ padding: "1.15rem 1.25rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "0.75rem", marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.65rem" }}>
                  <span style={{ fontSize: "1.05rem" }}>{c.icon}</span>
                  <div>
                    <div style={{ color: "var(--n-f0eae0)", fontSize: "0.9rem", fontWeight: 600 }}>{c.short}</div>
                    {c.critical && (
                      <span className="pd-badge" data-tone="warn" style={{ marginTop: 3, fontSize: 9.5, padding: "1px 7px" }}>
                        Critical Hurdle
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", gap: "0.35rem", alignItems: "center" }}>
                  {[1, 2, 3, 4, 5].map((n) => {
                    const active = score >= n;
                    return (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setScores((s) => ({ ...s, [c.id]: n }))}
                        style={{
                          width: 34,
                          height: 34,
                          borderRadius: 9,
                          background: active ? c.color : "var(--surface-glass)",
                          border: `1px solid ${active ? c.color : "var(--border-subtle)"}`,
                          color: active ? "#141210" : "var(--n-999)",
                          fontFamily: "var(--font-mono)",
                          fontWeight: 700,
                          fontSize: "0.82rem",
                          cursor: "pointer",
                        }}
                      >
                        {n}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    aria-label={`Notes for ${c.short}`}
                    title="Add interview notes"
                    onClick={() =>
                      setNotes((n) => ({ ...n, [c.id]: noteOpen ? undefined : "" }))
                    }
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      background: noteOpen ? "var(--gold-soft)" : "transparent",
                      border: `1px solid ${noteOpen ? "var(--gold-border)" : "var(--border-subtle)"}`,
                      borderRadius: 9,
                      color: noteOpen ? "var(--gold)" : "var(--n-999)",
                      width: 34,
                      height: 34,
                      cursor: "pointer",
                      marginLeft: "0.35rem",
                    }}
                  >
                    <FileText size={15} />
                  </button>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  background: "var(--surface-glass)",
                  borderLeft: `2px solid ${rubric.color}`,
                  borderRadius: "0 8px 8px 0",
                  padding: "0.6rem 0.85rem",
                  fontSize: "0.78rem",
                  color: score ? rubric.color : "var(--n-999)",
                  marginBottom: noteOpen ? "0.75rem" : 0,
                }}
              >
                {RubricIcon && <RubricIcon size={14} style={{ flexShrink: 0 }} />}
                <span>
                  {rubric.label && <strong>{rubric.label} </strong>}
                  {rubric.text}
                </span>
              </div>

              {noteOpen && (
                <textarea
                  value={notes[c.id]}
                  onChange={(e) => setNotes((n) => ({ ...n, [c.id]: e.target.value }))}
                  placeholder="Observed behaviors / specific evidence supporting this score..."
                  style={{
                    background: "var(--n-0d0d0d)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 10,
                    color: "var(--n-f0eae0)",
                    padding: "0.75rem",
                    fontFamily: "var(--font-sans)",
                    fontSize: "0.82rem",
                    width: "100%",
                    resize: "vertical",
                    minHeight: 68,
                  }}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Final Decision Banner */}
      {allFilled && (
        <motion.div
          className="pd-card"
          initial={{ scale: 0.96, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          style={{ border: `1.5px solid ${decision.color}`, marginBottom: "1.25rem" }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "1rem" }}>
            <div>
              <div style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                Final Assessment Result
              </div>
              <div
                style={{
                  color: isBlindMode && candidate ? "var(--ok-fg)" : "var(--n-f0eae0)",
                  fontFamily: "var(--font-display)",
                  fontSize: "1.3rem",
                  fontWeight: 600,
                  marginTop: "0.2rem",
                }}
              >
                {isBlindMode && candidate ? blindId : candidate || "Anonymous Candidate"}
              </div>
              <div style={{ fontSize: "0.76rem", color: "var(--n-999)", fontFamily: "var(--font-mono)", marginTop: 2 }}>
                {round}
              </div>
            </div>

            <div style={{ textAlign: "center" }}>
              <div style={{ color: decision.color, fontFamily: "var(--font-mono)", fontVariantNumeric: "tabular-nums", fontSize: "2.6rem", fontWeight: 700, lineHeight: 1.1 }}>
                {decision.score.toFixed(2)}
              </div>
              <div style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem" }}>
                weighted avg / 5.00
              </div>
            </div>

            <div
              style={{
                background: `${decision.color}18`,
                border: `1px solid ${decision.color}55`,
                borderRadius: 99,
                padding: "0.55rem 1.15rem",
                color: decision.color,
                fontFamily: "var(--font-mono)",
                fontSize: "0.78rem",
                fontWeight: 700,
                textAlign: "center",
              }}
            >
              {decision.label}
            </div>
          </div>

          {interviewer && (
            <div style={{ marginTop: "1rem", borderTop: "1px solid var(--border-subtle)", paddingTop: "0.85rem", color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.68rem", textTransform: "uppercase" }}>
              Evaluated by: {interviewer} · Date: {new Date().toLocaleDateString()}
            </div>
          )}
        </motion.div>
      )}

      {allFilled && (
        <ShareScorecardButton
          candidate={candidate}
          round={round}
          scores={scores}
          decision={decision}
          interviewer={interviewer}
        />
      )}

      {/* AI Notes Summarizer */}
      <div className="pd-card" style={{ marginTop: "1rem", marginBottom: "1rem" }}>
        <div style={{ ...iconRow, color: "#9B8EC4", fontFamily: "var(--font-mono)", fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.75rem", paddingBottom: "0.5rem", borderBottom: "1px solid var(--border-subtle)", width: "100%" }}>
          <Sparkles size={14} />
          <span>AI Notes Summarizer</span>
        </div>
        <p style={{ color: "var(--n-999)", fontSize: "0.82rem", marginTop: 0, marginBottom: "1rem" }}>
          Add notes via the note icon on each competency above, then generate a committee-ready summary.
        </p>
        <button
          type="button"
          onClick={generateSummary}
          disabled={summaryLoading}
          style={{
            width: "100%",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            background: summaryLoading ? "var(--surface-glass)" : "#9B8EC4",
            border: "none",
            color: summaryLoading ? "var(--n-999)" : "#141210",
            padding: "0.82rem 1.5rem",
            borderRadius: 12,
            cursor: summaryLoading ? "not-allowed" : "pointer",
            fontFamily: "var(--font-sans)",
            fontSize: "0.85rem",
            fontWeight: 700,
            marginBottom: summary ? "1rem" : 0,
          }}
        >
          {summaryLoading ? <Loader2 size={16} className="pd-spinner" style={{ border: 0 }} /> : <Sparkles size={16} />}
          <span>{summaryLoading ? "Generating Summary..." : "Generate AI Committee Summary"}</span>
        </button>

        {summary && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            style={{
              background: "var(--surface-glass)",
              border: "1px solid rgba(155, 142, 196, 0.35)",
              borderRadius: 12,
              padding: "1.15rem",
            }}
          >
            <div style={{ color: "var(--n-f0eae0)", fontSize: "0.86rem", lineHeight: 1.7, whiteSpace: "pre-wrap", marginBottom: "0.9rem" }}>
              {summary}
            </div>
            <button
              type="button"
              onClick={handleCopySummary}
              style={{
                ...iconRow,
                background: "transparent",
                border: "1px solid rgba(155, 142, 196, 0.55)",
                color: copied ? "var(--ok-fg)" : "#9B8EC4",
                padding: "0.48rem 0.9rem",
                borderRadius: 9,
                cursor: "pointer",
                fontSize: "0.78rem",
                fontWeight: 600,
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}
              <span>{copied ? "Copied!" : "Copy to Clipboard"}</span>
            </button>
          </motion.div>
        )}
      </div>

      {/* Print Button */}
      <button
        type="button"
        onClick={handlePrint}
        style={{
          width: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: "var(--surface-elevated)",
          border: "1px solid var(--border-subtle)",
          borderRadius: 12,
          color: "var(--n-ccc)",
          padding: "0.9rem",
          fontFamily: "var(--font-sans)",
          fontSize: "0.84rem",
          fontWeight: 600,
          cursor: "pointer",
        }}
      >
        <Printer size={16} />
        <span>Print / Export Scorecard</span>
      </button>
    </motion.div>
  );
}
