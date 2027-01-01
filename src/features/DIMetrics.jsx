import { useState } from "react";
import { motion } from "framer-motion";

// ── D&I ──
export function DIMetrics() {
  const [gender, setGender] = useState(43);
  const [bootcamp, setBootcamp] = useState(28);
  const [apac, setApac] = useState(38);
  const [mena, setMena] = useState(15);
  const [blind, setBlind] = useState(100);

  // Kalkulasi "Profitability & Innovation Score" berdasarkan target HireIQ
  const getScore = (val, target) => Math.min(val / target, 1);
  const avgScore = (getScore(gender, 40) + getScore(bootcamp, 20) + getScore(apac, 30) + getScore(mena, 20) + getScore(blind, 100)) / 5;
  
  // Max profit boost adalah 33% berdasarkan riset McKinsey
  const profitBoost = Math.round(avgScore * 33);
  
  const riskLevel = avgScore < 0.6 ? "HIGH RISK" : avgScore < 0.85 ? "MODERATE" : "LOW RISK";
  const riskColor = avgScore < 0.6 ? "#E8835A" : avgScore < 0.85 ? "#E8C35A" : "#74C476";

  const metricsData = [
    { id: 'gender', label: "Gender Diversity (Female%)", val: gender, set: setGender, target: 40, max: 100 },
    { id: 'bootcamp', label: "Bootcamp / Alt-Education Hires", val: bootcamp, set: setBootcamp, target: 20, max: 100 },
    { id: 'apac', label: "Geographic – APAC", val: apac, set: setApac, target: 30, max: 100 },
    { id: 'mena', label: "Geographic – MENA", val: mena, set: setMena, target: 20, max: 100 },
    { id: 'blind', label: "Blind Screening Adoption", val: blind, set: setBlind, target: 100, max: 100 },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <p style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Module 05 — Diversity & Inclusion</p>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.6rem, 4vw, 2.5rem)", color: "var(--n-f0eae0)", fontWeight: 700, margin: "0 0 1rem" }}>D&I Business Impact Simulator</h2>
        <p style={{ color: "var(--n-888)", lineHeight: 1.6, fontSize: "0.9rem", maxWidth: 750 }}>
          Diversity is not just a PR metric; it's a measurable driver of financial performance. Adjust your company's current D&I metrics below to see how reaching HireIQ's target standards impacts your profitability and innovation risk.
        </p>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "2rem", marginBottom: "2rem" }}>
        
        {/* Kiri: Interactive Sliders */}
        <div style={{ flex: "1 1 450px", display: "grid", gap: "1.2rem" }}>
          <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
            [ ADJUST COMPANY METRICS ]
          </div>
          {metricsData.map(m => {
            const isMet = m.val >= m.target;
            const barColor = isMet ? "#74C476" : "#E8835A";
            return (
              <div key={m.id} style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 6, padding: "1.25rem 1.5rem" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.75rem", flexWrap: "wrap", gap: "0.5rem" }}>
                  <span style={{ color: "var(--n-ccc)", fontSize: "0.85rem" }}>{m.label}</span>
                  <div style={{ display: "flex", gap: "0.75rem", alignItems: "center" }}>
                    <span style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem" }}>Target: {m.target}%</span>
                    <span style={{ color: barColor, fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", fontWeight: 700 }}>{m.val}%</span>
                  </div>
                </div>
                <input 
                  type="range" min="0" max={m.max} step="1" value={m.val} onChange={e => m.set(parseInt(e.target.value))} 
                  style={{ width: "100%", accentColor: barColor, cursor: "pointer" }} 
                />
              </div>
            );
          })}
        </div>

        {/* Kanan: Real-Time Impact Meter */}
        <div style={{ flex: "1 1 350px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          <div style={{ background: "var(--n-111)", border: `1px solid ${profitBoost >= 30 ? "#C8A97E" : "var(--n-1e1e1e)"}`, borderRadius: 8, padding: "2rem", textAlign: "center", position: "relative", overflow: "hidden" }}>
            {profitBoost >= 30 && <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 4, background: "#C8A97E", boxShadow: "0 0 15px #C8A97E" }} />}
            <div style={{ color: "var(--n-888)", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>Projected Profitability Boost</div>
            <div style={{ color: profitBoost >= 30 ? "#C8A97E" : "var(--n-f0eae0)", fontFamily: "'Playfair Display', serif", fontSize: "4rem", fontWeight: 700, lineHeight: 1 }}>
              +{profitBoost}<span style={{ fontSize: "2rem", fontWeight: 400 }}>%</span>
            </div>
            <div style={{ color: "var(--n-555)", fontSize: "0.75rem", marginTop: "0.5rem" }}>Based on McKinsey diversity data</div>
          </div>

          <div style={{ background: "var(--n-141414)", border: `1px solid ${riskColor}40`, borderRadius: 8, padding: "1.5rem", textAlign: "center", transition: "all 0.3s" }}>
            <div style={{ color: "var(--n-888)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>Echo-Chamber & Innovation Risk</div>
            <div style={{ color: riskColor, fontFamily: "'Playfair Display', serif", fontSize: "2rem", fontWeight: 700 }}>{riskLevel}</div>
            <div style={{ color: "var(--n-666)", fontSize: "0.8rem", marginTop: "0.5rem" }}>
              {riskLevel === "HIGH RISK" ? "Homogeneous teams miss market blind spots." : riskLevel === "MODERATE" ? "Good foundation, but lacks global perspective." : "Highly resilient and innovative workforce."}
            </div>
          </div>

        </div>
      </div>

      {/* AI Gap Analysis Report (Buat Orang Awam/CEO) */}
      <div style={{ background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "2rem", marginBottom: "2rem" }}>
        <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
          [ EXECUTIVE D&I GAP ANALYSIS ]
        </div>
        
        <ul style={{ paddingLeft: "1.2rem", margin: 0, display: "flex", flexDirection: "column", gap: "0.8rem", color: "var(--n-aaa)", fontSize: "0.85rem", lineHeight: 1.6 }}>
          {blind < 100 && <li><strong style={{color:"#E8835A"}}>Unconscious Bias Warning:</strong> Blind screening adoption is below 100%. Your hiring managers may be inadvertently rejecting top talent based on name/university prejudice. <em>Action: Mandate blind resume reviews.</em></li>}
          {gender < 40 && <li><strong style={{color:"#E8C35A"}}>Gender Imbalance:</strong> Female representation is at {gender}%. You are missing out on key consumer perspectives. <em>Action: Audit job descriptions for masculine-coded language.</em></li>}
          {(apac < 30 || mena < 20) && <li><strong style={{color:"#E8C35A"}}>Geographic Concentration:</strong> Heavy reliance on local talent. <em>Action: Expand sourcing to {apac < 30 ? "APAC" : ""} {mena < 20 ? "& MENA" : ""} regions to capture emerging market insights and lower wage arbitrage.</em></li>}
          {bootcamp < 20 && <li><strong style={{color:"#6BAED6"}}>Educational Elitism:</strong> Only {bootcamp}% of hires are from non-traditional paths (bootcamps). You are overpaying for Ivy-league/Tier-1 degrees when skills-based assessments prove bootcampers perform equally well.</li>}
          {profitBoost >= 30 && <li style={{color: "#74C476", listStyleType: "none", marginLeft: "-1.2rem", marginTop: "0.5rem"}}>✅ <strong>Excellent Health:</strong> Your metrics align with top-quartile global companies. You are structurally positioned to outperform competitors by up to 33%.</li>}
        </ul>

        {/* Tombol Print untuk presentasi ke CEO */}
        <button onClick={() => window.print()} style={{ width: "100%", background: "var(--n-1a1a1a)", border: "1px solid #C8A97E", color: "var(--gold)", padding: "1rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", fontWeight: "bold", textTransform: "uppercase", marginTop: "1.5rem", transition: "all 0.3s" }} onMouseOver={(e) => { e.target.style.background = "#C8A97E"; e.target.style.color = "var(--n-000)"; }} onMouseOut={(e) => { e.target.style.background = "var(--n-1a1a1a)"; e.target.style.color = "#C8A97E"; }}>
          📄 Export D&I Impact Report for Leadership
        </button>
      </div>

      {/* FITUR LAMA: SCIENCE & BUSINESS IMPACT (TETAP ADA) */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
        <div style={{ background: "var(--n-0f1f0f)", border: "1px solid #1A3A1A", borderRadius: 8, padding: "1.5rem" }}>
          <div style={{ color: "#74C476", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", marginBottom: "0.75rem" }}>SCIENCE BASIS</div>
          <div style={{ color: "var(--n-ccc)", fontSize: "0.83rem", lineHeight: 1.7 }}>
            Blind screening removes names, photos & university from first-round review.
            Research shows identical resumes with "white-sounding" names get <span style={{ color: "#74C476", fontWeight: 600 }}>50% more callbacks</span> (Bertrand & Mullainathan, 2004).
          </div>
        </div>
        <div style={{ background: "var(--n-0f1a2f)", border: "1px solid #1A2A4A", borderRadius: 8, padding: "1.5rem" }}>
          <div style={{ color: "#6BAED6", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", marginBottom: "0.75rem" }}>BUSINESS IMPACT</div>
          <div style={{ color: "var(--n-ccc)", fontSize: "0.83rem", lineHeight: 1.7 }}>
            Companies with diverse executive teams are <span style={{ color: "#6BAED6", fontWeight: 600 }}>33% more likely</span> to outperform on profitability (McKinsey).
            Diverse teams spot opportunities homogeneous teams miss.
          </div>
        </div>
      </div>
    </motion.div>
  );
}
