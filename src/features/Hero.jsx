import { motion } from "framer-motion";

// ─── HERO ─────────────────────────────────────────────────────────────────────
export function Hero({ onStart, stats, onReset }) {
  return (
    <div style={{
      minHeight: "100vh", display: "flex", flexDirection: "column", justifyContent: "center",
      alignItems: "center", textAlign: "center", padding: "2rem",
      background: "radial-gradient(ellipse at 50% 0%, var(--n-1a1208) 0%, var(--n-0d0d0d) 60%)"
    }}>
      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 30 }} 
        animate={{ opacity: 1, scale: 1, y: 0 }} 
        transition={{ duration: 0.8, ease: "easeOut" }}
      >
        <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.25em", textTransform: "uppercase", marginBottom: "1.5rem" }}>
          ✦ HireIQ · HR Technical Analysis ✦
        </div>
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: "clamp(2.5rem, 8vw, 5.5rem)",
          color: "var(--n-f0eae0)", fontWeight: 700, lineHeight: 1.1,
          margin: "0 0 1.5rem"
        }}>
          Hiring Intelligence<br /><span style={{ color: "var(--gold)" }}>Platform</span>
        </h1>
        <p style={{ color: "var(--n-666)", fontSize: "1rem", maxWidth: 540, lineHeight: 1.7, margin: "0 auto 2.5rem" }}>
          A living, interactive system built on the HireIQ HR Technical Analysis.
          Science-backed · Data-driven · Non-compensatory scoring logic.
        </p>
        <div style={{ display: "flex", gap: "1rem", justifyContent: "center", flexWrap: "wrap", marginBottom: "3rem" }}>
          {["8 Competencies", "T-Shaped Scoring", "D&I Dashboard", "90-Day Blueprint"].map(tag => (
            <motion.span whileHover={{ scale: 1.1, backgroundColor: "#C8A97E", color: "#000" }} key={tag} style={{ background: "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 20, padding: "0.4rem 0.9rem", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.68rem", letterSpacing: "0.06em", cursor: "default", transition: "all 0.2s" }}>{tag}</motion.span>
          ))}
        </div>
        <motion.button 
          whileHover={{ scale: 1.05, boxShadow: "0 0 50px #C8A97E66" }}
          whileTap={{ scale: 0.95 }}
          onClick={onStart} style={{
          background: "#C8A97E", border: "none", borderRadius: 4,
          color: "#0D0D0D", padding: "1rem 2.5rem",
          fontFamily: "'DM Mono', monospace", fontSize: "0.85rem",
          fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase",
          cursor: "pointer", boxShadow: "0 0 30px #C8A97E33"
        }}>Enter Platform →</motion.button>
        {stats.total > 0 && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", marginTop: "2rem" }}>
            <div style={{ display: "flex", gap: "2rem", justifyContent: "center", flexWrap: "wrap" }}>
              {[
                { label: "Total Evaluated", val: stats.total },
                { label: "Strong Hires", val: stats.strongHires },
                { label: "Avg Score", val: stats.avgScore.toFixed(2) },
              ].map(s => (
                <div key={s.label} style={{ textAlign: "center" }}>
                  <div style={{ color: "var(--gold)", fontFamily: "'Playfair Display', serif", fontSize: "1.8rem", fontWeight: 700 }}>{s.val}</div>
                  <div style={{ color: "var(--n-444)", fontFamily: "'DM Mono', monospace", fontSize: "0.6rem", textTransform: "uppercase" }}>{s.label}</div>
                </div>
              ))}
            </div>
            
            {/* Tombol Reset Data */}
            <button 
              onClick={onReset}
              style={{
                background: "transparent", border: "1px solid #E8835A", color: "#E8835A", padding: "0.4rem 0.8rem", borderRadius: 4, fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", cursor: "pointer", textTransform: "uppercase", marginTop: "0.5rem", transition: "all 0.3s"
              }}
              onMouseOver={(e) => { e.target.style.background = "#E8835A"; e.target.style.color = "var(--n-000)"; }}
              onMouseOut={(e) => { e.target.style.background = "transparent"; e.target.style.color = "#E8835A"; }}
            >
              ↺ Reset Data
            </button>
          </div>
        )}
        <div style={{ marginTop: "1rem", color: "var(--n-333)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>
          by Alfin Yudistira · HireIQ · 2025
        </div>
      </motion.div>
    </div>
  );
}
