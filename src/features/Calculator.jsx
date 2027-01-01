import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis } from "recharts";
import { COMPETENCIES } from "../data.js";
import { getDecision } from "./getDecision.jsx";
import { ComparisonModal } from "./ComparisonModal.jsx";
import { PDFExportButton } from "./PDFExportButton.jsx";
import { EmailDraftGenerator } from "./EmailDraftGenerator.jsx";

// ── CALCULATOR ──
export function Calculator({ showToast, fireConfetti, recordEval }) {
  const [candidateName, setCandidateName] = useState("");
  const [expectedSalary, setExpectedSalary] = useState(8000000);
  const [scores, setScores] = useState({});
  const [softScores, setSoftScores] = useState({});
  const [savedCandidates, setSavedCandidates] = useState([]);
  const [showComparison, setShowComparison] = useState(false);
    // Fungsi Export ke CSV
  const downloadCSV = () => {
    if (savedCandidates.length === 0) {
      showToast?.("There is no candidate data to export yet!", "#E8835A");
      return;
    }
    const headers = ["Rank", "Candidate Name", "Weighted Score", "Expected Salary (IDR)", "Recommendation"];
    const rows = savedCandidates.sort((a, b) => b.score - a.score).map((c, i) => [
      i + 1,
      c.name || "Anonymous",
      c.score.toFixed(2),
      c.salary,
      c.label
    ]);
    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "Candidate_Shortlist.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast?.("Data successfully downloaded as CSV", "#74C476");
  };


  // Tambahan Data Culture & Soft Skill
  const SOFT_SKILLS = [
    { id: "comm", label: "Communication", short: "Communication", color: "#B39DDB", icon: "🗣️" },
    { id: "prob", label: "Problem Solving", short: "Problem Solv", color: "#80CBC4", icon: "🧠" },
    { id: "culture", label: "Culture Fit", short: "Culture Fit", color: "#FFCC80", icon: "🤝" },
    { id: "adapt", label: "Adaptability", short: "Adaptability", color: "#F48FB1", icon: "🔄" }
  ];

  const decision = getDecision(scores);
  const allCoreFilled = COMPETENCIES.every(c => scores[c.id] !== undefined);
  const allSoftFilled = SOFT_SKILLS.every(c => softScores[c.id] !== undefined);
  const allFilled = allCoreFilled && allSoftFilled;

  // Data Radar Chart Gabungan (Hard Skill + Soft Skill)
  const radarData = [
    ...COMPETENCIES.map(c => ({ subject: c.short, Ideal: c.critical ? 4 : 3, Candidate: scores[c.id] || 0, fullMark: 5 })),
    ...SOFT_SKILLS.map(c => ({ subject: c.short, Ideal: 4, Candidate: softScores[c.id] || 0, fullMark: 5 }))
  ];

  // Logika Budgeting & Negosiasi
  const maxBudget = 10000000; // Maksimal budget perusahaan 10 Juta
  let finalDecisionLabel = decision.label;
  let finalDecisionColor = decision.color;
  let salaryNote = "";

    if (allFilled) {
    if (decision.score >= 4.0) {
      finalDecisionLabel = expectedSalary > maxBudget ? "STRONG HIRE (NEGOTIATE)" : "STRONG HIRE";
      finalDecisionColor = expectedSalary > maxBudget ? "#F4A460" : "#74C476";
      salaryNote = expectedSalary > maxBudget ? "⚠️ Exceeds budget. Strong candidate, negotiation required." : "✅ Within budget. Excellent ROI.";
    } else if (decision.score >= 3.0) {
      finalDecisionLabel = expectedSalary > maxBudget ? "TEAM DISCUSSION (OVER BUDGET)" : "MAYBE (TEAM DISCUSSION)";
      finalDecisionColor = "#E8C35A"; // Warna Kuning/Gold
      salaryNote = expectedSalary > maxBudget ? "⚠️ Over budget for a borderline candidate." : "✅ Within budget. Review potential.";
    } else {
      finalDecisionLabel = "NO HIRE";
      finalDecisionColor = "#E8835A";
      salaryNote = "❌ Does not meet minimum requirements.";
    }
  }

  // Logika Predictive ROI & Retention
  let breakEven = 0;
  let retention = 0;
  if (allFilled) {
     breakEven = decision.score >= 4.0 ? 3 : decision.score >= 3.0 ? 6 : 12; 
     const cultureBonus = softScores.culture ? (softScores.culture / 5) * 20 : 10;
     retention = Math.min(Math.round((decision.score / 5) * 75 + cultureBonus), 98); 
  }
  
  // Fungsi Pembuat Report Otomatis
  const getReport = () => {
    if (!allFilled) return <div style={{ color: "var(--n-555)", fontSize: "0.8rem", marginTop: "1rem" }}>Fill all competencies to generate AI report...</div>;
    
    const allSkills = [...COMPETENCIES.map(c => ({...c, score: scores[c.id]})), ...SOFT_SKILLS.map(c => ({...c, score: softScores[c.id]}))];
    const strengths = allSkills.filter(s => s.score >= 4).map(s => s.short);
    const weaknesses = allSkills.filter(s => s.score <= 2).map(s => s.short);

    return (
      <div style={{ fontSize: "0.8rem", color: "var(--n-aaa)", lineHeight: 1.6, textAlign: "left", marginTop: "1.5rem", padding: "1.2rem", background: "var(--n-0a0a0a)", borderRadius: 8, border: "1px solid var(--n-222)" }}>
        <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", marginBottom: "0.8rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
          [ AUTOMATED CANDIDATE ANALYSIS ]
        </div>
        <div style={{ marginBottom: "0.5rem" }}>
          <strong style={{ color: "var(--n-ddd)" }}>Profile:</strong> {candidateName || "Anonymous Candidate"}
        </div>
        <div style={{ marginBottom: "0.5rem" }}>
          <strong style={{ color: "#74C476" }}>💪 Core Strengths:</strong> {strengths.length > 0 ? strengths.join(", ") : "None identified."}
        </div>
        <div style={{ marginBottom: "0.5rem" }}>
          <strong style={{ color: "#E8835A" }}>⚠️ Areas to Improve:</strong> {weaknesses.length > 0 ? weaknesses.join(", ") : "Solid across all dimensions."}
        </div>
        <div>
          <strong style={{ color: expectedSalary > maxBudget ? "#F4A460" : "#74C476" }}>💰 Comp. Analysis:</strong> {salaryNote}
        </div>
      </div>
    );
  };

  const formatIDR = (value) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(value);

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <p style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Module 01 — Core Evaluation</p>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.6rem, 4vw, 2.5rem)", color: "var(--n-f0eae0)", fontWeight: 700, margin: "0 0 1rem" }}>Candidate Fit & Value Calculator</h2>
      </div>

      {/* Bagian Atas: Nama & Salary */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1.5rem", marginBottom: "2rem", background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
         <div>
            <label style={{ display: "block", color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Candidate Full Name</label>
            <input value={candidateName} onChange={e => setCandidateName(e.target.value)} placeholder="e.g. John Doe"
              style={{ background: "var(--n-141414)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--n-f0eae0)", padding: "0.75rem 1rem", fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", width: "100%", boxSizing: "border-box" }} />
         </div>
         <div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
                <label style={{ color: "var(--n-666)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", letterSpacing: "0.1em", textTransform: "uppercase" }}>Expected Monthly Salary (IDR)</label>
                <span style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.85rem", fontWeight: 700 }}>{formatIDR(expectedSalary)}</span>
            </div>
            <input 
              type="range" min="4000000" max="20000000" step="500000" 
              value={expectedSalary} 
              onChange={e => setExpectedSalary(Number(e.target.value))}
              style={{ width: "100%", accentColor: "#C8A97E", cursor: "pointer", marginTop: "0.5rem" }}
            />
         </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "2rem" }}>
        {/* Bagian Kiri: Sliders Hard Skill & Soft Skill */}
        <div style={{ flex: "1 1 450px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          
          <div style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ color: "var(--n-888)", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", textTransform: "uppercase", margin: 0 }}>Technical Competencies (Hard Skills)</h3>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: 60, height: 4, background: "var(--n-1a1a1a)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${(Object.keys(scores).length / COMPETENCIES.length) * 100}%`, height: "100%", background: allCoreFilled ? "#74C476" : "#C8A97E", transition: "width 0.3s" }} />
                </div>
                <span style={{ color: allCoreFilled ? "#74C476" : "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>
                  {Object.keys(scores).length}/{COMPETENCIES.length}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.2rem" }}>
              {COMPETENCIES.map(c => (
                <div key={c.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                    <span style={{ color: "var(--n-ddd)", fontSize: "0.75rem", fontWeight: 500 }}>{c.icon} {c.short}</span>
                    <span style={{ color: c.color, fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", fontWeight: 700 }}>{scores[c.id] || 0}</span>
                  </div>
                  <input type="range" min="0" max="5" step="1" value={scores[c.id] || 0} onChange={e => setScores({ ...scores, [c.id]: parseInt(e.target.value) })} style={{ width: "100%", accentColor: c.color, cursor: "pointer" }} />
                </div>
              ))}
            </div>
          </div>

          <div style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
              <h3 style={{ color: "var(--n-888)", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", textTransform: "uppercase", margin: 0 }}>Culture Fit & Soft Skills</h3>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <div style={{ width: 60, height: 4, background: "var(--n-1a1a1a)", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ width: `${(Object.keys(softScores).length / SOFT_SKILLS.length) * 100}%`, height: "100%", background: allSoftFilled ? "#74C476" : "#C8A97E", transition: "width 0.3s" }} />
                </div>
                <span style={{ color: allSoftFilled ? "#74C476" : "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>
                  {Object.keys(softScores).length}/{SOFT_SKILLS.length}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.2rem" }}>
              {SOFT_SKILLS.map(c => (
                <div key={c.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.4rem" }}>
                    <span style={{ color: "var(--n-ddd)", fontSize: "0.75rem", fontWeight: 500 }}>{c.icon} {c.short}</span>
                    <span style={{ color: c.color, fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", fontWeight: 700 }}>{softScores[c.id] || 0}</span>
                  </div>
                  <input type="range" min="0" max="5" step="1" value={softScores[c.id] || 0} onChange={e => setSoftScores({ ...softScores, [c.id]: parseInt(e.target.value) })} style={{ width: "100%", accentColor: c.color, cursor: "pointer" }} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bagian Kanan: Radar Chart & Report */}
        <div style={{ flex: "1 1 450px", display: "flex", flexDirection: "column", gap: "1.5rem" }}>
          <div style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem", height: 350, display: "flex", justifyContent: "center", alignItems: "center" }}>
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="65%" data={radarData}>
                <PolarGrid stroke="var(--n-333)" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--n-888)', fontSize: 10, fontFamily: "'DM Mono', monospace" }} />
                <PolarRadiusAxis angle={30} domain={[0, 5]} tick={{ fill: 'transparent' }} axisLine={false} tickLine={false} />
                <Radar name="Ideal Target" dataKey="Ideal" stroke="var(--n-555)" fill="var(--n-555)" fillOpacity={0.1} />
                <Radar name="Candidate Eval" dataKey="Candidate" stroke="#C8A97E" fill="#C8A97E" fillOpacity={0.6} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--n-1a1a1a)', border: '1px solid var(--n-333)', borderRadius: '8px', color: 'var(--n-fff)', fontSize: '0.8rem' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <motion.div animate={{ borderColor: finalDecisionColor }} style={{ background: "var(--n-111)", border: "2px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem", textAlign: "center" }}>
            <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Final Recommendation</div>
            <div style={{ color: finalDecisionColor, fontFamily: "'Playfair Display', serif", fontSize: "2.5rem", fontWeight: 700, margin: "0.5rem 0" }}>
              {allFilled ? decision.score.toFixed(2) : "—"}
            </div>
            <div style={{ background: `${finalDecisionColor}15`, display: "inline-block", padding: "0.5rem 1rem", borderRadius: 4, color: finalDecisionColor, fontFamily: "'DM Mono', monospace", fontSize: "1rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              {allFilled ? finalDecisionLabel : "Awaiting Evaluation Input"}
            </div>
            
            {/* Munculin Report Disini */}
            {getReport()}

                        {/* Predictive ROI Engine UI */}
            {allFilled && (
              <div style={{ background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.2rem", marginTop: "1rem", textAlign: "left", display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                <div style={{ borderRight: "1px solid var(--n-222)" }}>
                  <div style={{ color: "var(--n-888)", fontSize: "0.65rem", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: "0.2rem" }}>Est. Break-Even</div>
                  <div style={{ color: "var(--gold)", fontSize: "1.5rem", fontWeight: "bold", fontFamily: "'Playfair Display', serif" }}>{breakEven} <span style={{ fontSize: "0.8rem", fontFamily: "'DM Mono', monospace", fontWeight: "normal", color: "var(--n-666)" }}>Months</span></div>
                </div>
                <div style={{ paddingLeft: "0.5rem" }}>
                  <div style={{ color: "var(--n-888)", fontSize: "0.65rem", textTransform: "uppercase", fontFamily: "'DM Mono', monospace", marginBottom: "0.2rem" }}>1-Year Retention</div>
                  <div style={{ color: "#74C476", fontSize: "1.5rem", fontWeight: "bold", fontFamily: "'Playfair Display', serif" }}>{retention}<span style={{ fontSize: "1rem", fontWeight: "normal", color: "var(--n-666)" }}>%</span></div>
                </div>
              </div>
            )}

            {/* B5: Email Draft Generator */}
            {allFilled && (
              <EmailDraftGenerator
                candidateName={candidateName}
                decision={finalDecisionLabel}
                decisionColor={finalDecisionColor}
                score={decision.score}
                salary={expectedSalary}
                strengths={[...COMPETENCIES.map(c => ({...c, score: scores[c.id]})), ...([
                  { id: "comm", short: "Communication", score: softScores["comm"] },
                  { id: "prob", short: "Problem Solving", score: softScores["prob"] },
                  { id: "culture", short: "Culture Fit", score: softScores["culture"] },
                  { id: "adapt", short: "Adaptability", score: softScores["adapt"] },
                ])].filter(s => s.score >= 4).map(s => s.short)}
                weaknesses={[...COMPETENCIES.map(c => ({...c, score: scores[c.id]}))].filter(s => s.score <= 2).map(s => s.short)}
              />
            )}
            
 {/* B2: Proper PDF Export */}
            {allFilled && (
              <PDFExportButton
                label="📄 Export Professional PDF Report"
                type="Candidate Evaluation"
                data={{
                  name: candidateName,
                  score: decision.score,
                  grade: decision.grade,
                  label: finalDecisionLabel,
                  salary: expectedSalary,
                  breakEven,
                  retention,
                  allSkills: [
                    ...COMPETENCIES.map(c => ({ ...c, score: scores[c.id] })),
                    ...([
                      { id: "comm", short: "Communication", score: softScores["comm"] },
                      { id: "prob", short: "Problem Solving", score: softScores["prob"] },
                      { id: "culture", short: "Culture Fit", score: softScores["culture"] },
                      { id: "adapt", short: "Adaptability", score: softScores["adapt"] },
                    ])
                  ],
                  competencies: COMPETENCIES.map(c => ({ ...c, score: scores[c.id] })),
                }}
              />
            )}

            {/* Tombol Reset Pindah Ke Dalam Sini */}
            <button 
              onClick={() => {
    if (!allFilled) return;
                recordEval?.(decision.score, finalDecisionLabel);
    if (decision.score >= 4.0) { fireConfetti?.(); showToast?.("🏆 STRONG HIRE saved to shortlist!", "#74C476"); }
    else if (decision.score >= 3.5) { showToast?.("✓ Candidate saved to comparison pool", "#C8A97E"); }
    else { showToast?.("⚠️ Candidate saved — review recommended", "#E8C35A"); }
    setSavedCandidates(prev => [...prev, {
      name: candidateName || "Anonymous",
      salary: expectedSalary,
      score: decision.score,
      label: finalDecisionLabel,
      color: finalDecisionColor,
      scores: {...scores},
      softScores: {...softScores}
    }]);
    setCandidateName(""); 
    setExpectedSalary(8000000); 
    setScores({}); 
    setSoftScores({});
  }}
  style={{ width: "100%", marginTop: "0.75rem", background: allFilled ? "var(--n-1a2a1a)" : "transparent", border: `1px solid ${allFilled ? "#74C476" : "var(--n-2a2a2a)"}`, color: allFilled ? "#74C476" : "var(--n-555)", padding: "0.75rem", borderRadius: 4, cursor: allFilled ? "pointer" : "not-allowed", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem" }}>
  + Save & Compare Next Candidate
</button>

<button onClick={() => { setCandidateName(""); setExpectedSalary(8000000); setScores({}); setSoftScores({}); }} 
  style={{ width: "100%", marginTop: "0.5rem", background: "transparent", border: "1px solid var(--n-2a2a2a)", color: "var(--n-555)", padding: "0.75rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem" }}>
  ↺ Reset Without Saving
</button>

 </motion.div>
    </div>
  </div>

  {savedCandidates.length > 0 && (
    <div style={{ marginTop: "3rem", borderTop: "1px dashed var(--n-333)", paddingTop: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
        <div>
          <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase" }}>Comparison Pool</div>
          <h3 style={{ color: "var(--n-f0eae0)", fontFamily: "'Playfair Display', serif", fontSize: "1.5rem", margin: "0.25rem 0 0" }}>Candidate Shortlist</h3>
        </div>
        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button
            onClick={() => setShowComparison(true)}
            disabled={savedCandidates.length < 2}
            style={{ background: savedCandidates.length >= 2 ? "#1A2A3A" : "transparent", border: `1px solid ${savedCandidates.length >= 2 ? "#6BAED6" : "var(--n-2a2a2a)"}`, color: savedCandidates.length >= 2 ? "#6BAED6" : "var(--n-444)", padding: "0.5rem 1rem", borderRadius: 4, cursor: savedCandidates.length >= 2 ? "pointer" : "not-allowed", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", fontWeight: 700 }}>
            ⚡ Compare Head-to-Head
          </button>
          <button onClick={() => setSavedCandidates([])} style={{ background: "transparent", border: "1px solid var(--n-2a2a2a)", color: "var(--n-555)", padding: "0.5rem 1rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem" }}>
            Clear All
          </button>
        </div>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "'DM Mono', monospace", fontSize: "0.78rem" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid var(--n-2a2a2a)" }}>
              {["Rank", "Candidate", "Weighted Score", "Expected Salary", "Recommendation"].map(h => (
                <th key={h} style={{ color: "var(--n-555)", textAlign: "left", padding: "0.75rem 1rem", textTransform: "uppercase", fontSize: "0.65rem", letterSpacing: "0.08em" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...savedCandidates]
              .sort((a, b) => b.score - a.score)
              .map((c, i) => (
                <tr key={i} style={{ borderBottom: "1px solid var(--n-1a1a1a)", background: i === 0 ? "var(--n-0f1a0f)" : "transparent" }}>
                  <td style={{ padding: "1rem", color: i === 0 ? "#74C476" : "var(--n-555)" }}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `#${i + 1}`}
                  </td>
                  <td style={{ padding: "1rem", color: "var(--n-f0eae0)", fontWeight: i === 0 ? 700 : 400 }}>{c.name}</td>
                  <td style={{ padding: "1rem" }}>
                    <span style={{ color: c.color, fontSize: "1.1rem", fontWeight: 700 }}>{c.score.toFixed(2)}</span>
                    <span style={{ color: "var(--n-444)", fontSize: "0.7rem" }}> / 5.00</span>
                  </td>
                  <td style={{ padding: "1rem", color: "var(--n-888)" }}>
                    {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(c.salary)}
                  </td>
                  <td style={{ padding: "1rem" }}>
                    <span style={{ background: `${c.color}15`, border: `1px solid ${c.color}40`, color: c.color, padding: "0.3rem 0.6rem", borderRadius: 3, fontSize: "0.7rem" }}>
                      {c.label}
                    </span>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
            <button 
        onClick={downloadCSV} 
        style={{ marginTop: "1.5rem", width: "100%", background: "transparent", border: "1px solid #6BAED6", color: "#6BAED6", padding: "0.8rem 1rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", fontWeight: "bold", textTransform: "uppercase", transition: "all 0.3s" }}
        onMouseOver={(e) => { e.target.style.background = "#6BAED6"; e.target.style.color = "var(--n-000)"; }}
        onMouseOut={(e) => { e.target.style.background = "transparent"; e.target.style.color = "#6BAED6"; }}
      >
        📥 Download Data as CSV (Excel)
      </button>
    </div>
  )}

      {savedCandidates.length >= 2 && (
        <div style={{ marginTop: "2rem", background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "2rem" }}>
          <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1.5rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
            [ COMPETENCY COMPARISON CHART ]
          </div>
                    <ResponsiveContainer width="100%" height={300}>
            <BarChart data={COMPETENCIES.map(c => ({
              name: c.short,
              ...Object.fromEntries(savedCandidates.map((cand, i) => [`${cand.name.split(" ")[0]} #${i + 1}`, cand.scores[c.id] || 0]))
            }))} margin={{ top: 5, right: 10, left: -20, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--n-1a1a1a)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--n-666)', fontSize: 10, fontFamily: "'DM Mono', monospace" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} tick={{ fill: 'var(--n-444)', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--n-0d0d0d)', border: '1px solid var(--n-333)', borderRadius: 8, fontFamily: "'DM Mono', monospace", fontSize: '0.75rem' }} />
              <Legend wrapperStyle={{ fontFamily: "'DM Mono', monospace", fontSize: '0.72rem' }} />
              {savedCandidates.map((cand, i) => (
                <Bar key={i} dataKey={`${cand.name.split(" ")[0]} #${i + 1}`} fill={["#C8A97E","#74C476","#6BAED6","#9B8EC4","#E8835A"][i % 5]} radius={[3,3,0,0]} />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div style={{ marginTop: "3rem", background: "var(--n-0a0a0a)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "2rem" }}>
        <div style={{ color: "var(--gold)", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1.5rem", borderBottom: "1px solid var(--n-222)", paddingBottom: "0.5rem" }}>
          [ SCIENCE REFERENCE — Validity Coefficients (Schmidt & Hunter, 2016) ]
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "1rem" }}>
          {[
            { method: "Work Sample Tests", coef: 0.54, color: "#74C476", note: "Used in Round 2" },
            { method: "Structured Interview", coef: 0.51, color: "var(--gold)", note: "All 3 rounds" },
            { method: "Cognitive Ability", coef: 0.51, color: "#9B8EC4", note: "Case study proxy" },
            { method: "Resume Screening", coef: 0.18, color: "#E8C35A", note: "Baseline only" },
            { method: "Years of Experience", coef: 0.16, color: "#E8835A", note: "Not predictive" },
            { method: "Reference Checks", coef: 0.26, color: "#6BAED6", note: "Supplementary" },
          ].map(d => (
            <div key={d.method} style={{ background: "var(--n-111)", border: `1px solid ${d.color}22`, borderRadius: 6, padding: "1.25rem", textAlign: "center" }}>
              <div style={{ color: d.color, fontFamily: "'Playfair Display', serif", fontSize: "2rem", fontWeight: 700 }}>{d.coef}</div>
              <div style={{ color: "var(--n-ddd)", fontSize: "0.78rem", fontWeight: 500, margin: "0.4rem 0 0.25rem" }}>{d.method}</div>
              <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.62rem" }}>{d.note}</div>
              <div style={{ marginTop: "0.75rem", height: 4, background: "var(--n-1a1a1a)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{ width: `${d.coef * 100}%`, height: "100%", background: d.color, borderRadius: 2 }} />
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: "1rem", color: "var(--n-444)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textAlign: "center" }}>
          Validity coefficient = correlation between selection method and actual job performance (0 = none, 1 = perfect)
        </div>
      </div>

<AnimatePresence>
        {showComparison && savedCandidates.length >= 2 && (
          <ComparisonModal
            candidates={savedCandidates}
            onClose={() => setShowComparison(false)}
          />
        )}
      </AnimatePresence>
      
</motion.div>
);
}
