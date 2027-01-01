import { useState } from "react";
import { motion } from "framer-motion";

// ── SHARE SCORECARD ──
export function ShareScorecardButton({ candidate, round, scores, decision, interviewer }) {
  const [copied, setCopied] = useState(false);
  const [showPreview, setShowPreview] = useState(false);

  const generateShareLink = () => {
    // Encode semua data scorecard ke URL params (read-only snapshot)
    const payload = {
      c: candidate || "Anonymous",
      r: round,
      s: scores,
      d: decision?.label,
      sc: decision?.score?.toFixed(2),
      i: interviewer,
      t: new Date().toLocaleDateString("id-ID"),
    };
    const encoded = btoa(encodeURIComponent(JSON.stringify(payload)));
    return `${window.location.origin}${window.location.pathname}?scorecard=${encoded}`;
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generateShareLink());
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div style={{ background: "#0A0A0A", border: "1px solid #1E1E1E", borderRadius: 8, padding: "1.25rem", marginBottom: "1rem" }}>
      <div style={{ color: "#7EB5A6", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1rem", borderBottom: "1px solid #222", paddingBottom: "0.5rem" }}>
        [ SHARE SCORECARD ]
      </div>

      <p style={{ color: "#666", fontSize: "0.78rem", lineHeight: 1.6, marginBottom: "1rem" }}>
        Generate a read-only snapshot link to share with your hiring committee. All scores and notes are encoded in the URL — no server required.
      </p>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <button
          onClick={handleCopy}
          style={{
            flex: 1,
            background: copied ? "#1A3A2A" : "#0A1A18",
            border: `1px solid ${copied ? "#74C476" : "#7EB5A6"}`,
            color: copied ? "#74C476" : "#7EB5A6",
            padding: "0.75rem",
            borderRadius: 4,
            cursor: "pointer",
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.75rem",
            fontWeight: 700,
            textTransform: "uppercase",
            transition: "all 0.3s",
          }}
        >
          {copied ? "✓ Link Copied to Clipboard!" : "🔗 Copy Share Link"}
        </button>

        <button
          onClick={() => setShowPreview(!showPreview)}
          style={{
            background: "transparent",
            border: "1px solid #2A2A2A",
            color: "#555",
            padding: "0.75rem 1rem",
            borderRadius: 4,
            cursor: "pointer",
            fontFamily: "'DM Mono', monospace",
            fontSize: "0.72rem",
          }}
        >
          {showPreview ? "Hide" : "Preview"}
        </button>
      </div>

      {showPreview && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          style={{ marginTop: "1rem", background: "#111", border: "1px solid #7EB5A644", borderRadius: 6, padding: "1.25rem" }}
        >
          <div style={{ color: "#7EB5A6", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase", marginBottom: "0.75rem" }}>
            Scorecard Snapshot Preview
          </div>
          <div style={{ display: "grid", gap: "0.5rem" }}>
            {[
              { label: "Candidate", val: candidate || "Anonymous" },
              { label: "Round", val: round },
              { label: "Interviewer", val: interviewer || "—" },
              { label: "Decision", val: decision?.label || "—" },
              { label: "Score", val: `${decision?.score?.toFixed(2) || "—"} / 5.00` },
              { label: "Date", val: new Date().toLocaleDateString("id-ID") },
            ].map(row => (
              <div key={row.label} style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", borderBottom: "1px solid #1A1A1A", paddingBottom: "0.4rem" }}>
                <span style={{ color: "#555", fontFamily: "'DM Mono', monospace" }}>{row.label}</span>
                <span style={{ color: "#DDD" }}>{row.val}</span>
              </div>
            ))}
          </div>
          <div style={{ marginTop: "1rem", color: "#333", fontFamily: "'DM Mono', monospace", fontSize: "0.6rem", wordBreak: "break-all" }}>
            {generateShareLink().substring(0, 80)}...
          </div>
        </motion.div>
      )}
    </div>
  );
}
