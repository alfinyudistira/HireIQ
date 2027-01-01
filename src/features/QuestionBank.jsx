import { aiFetch } from "../enhance/ai.js";
import { isDefault, genericQuestions, roleName } from "../role.js";
import { COMPETENCIES } from "../data.js";
import { useState } from "react";
import { motion } from "framer-motion";

// ── QUESTION BANK ──
export function QuestionBank() {
  const [activeRound, setActiveRound] = useState("all");
  const [activeComp, setActiveComp] = useState("all");
  const [notes, setNotes] = useState({});

  const QUESTIONS = [
    { id: 1, round: "Round 1", comp: "culture", text: "Walk me through your journey into digital marketing. What drew you to this field, and how has your focus evolved over time?", intent: "Self-awareness, career narrative clarity" },
    { id: 2, round: "Round 1", comp: "culture", text: "Looking at our company's current social media presence, what's your first impression? What would you keep doing, and what might you try differently?", intent: "Preparation, critical thinking, diplomacy" },
    { id: 3, round: "Round 1", comp: "culture", text: "Tell me about a time when a campaign you worked on completely flopped. What happened, and what did you take away from it?", intent: "Growth mindset, psychological safety signal" },
    { id: 4, round: "Round 1", comp: "analytics", text: "If I asked you to set up a lead generation campaign tomorrow, what platforms would you consider and why? Walk me through your thinking process.", intent: "Strategic thinking, platform knowledge" },
    { id: 5, round: "Round 1", comp: "email", text: "How do you typically approach audience segmentation for email campaigns? Give me a real example from your past work.", intent: "Technical depth, real-world application" },
    { id: 6, round: "Round 2", comp: "pm", text: "Our content calendar is running two weeks behind schedule, there's a product launch happening in 10 days, and your paid ad budget just got cut by 30%. How do you prioritize?", intent: "Prioritization under pressure, resourcefulness" },
    { id: 7, round: "Round 2", comp: "culture", text: "Describe a situation where you and a colleague had completely different ideas about how to approach a campaign. How did you work through it?", intent: "Collaborative problem-solving, ego-free communication" },
    { id: 8, round: "Round 2", comp: "analytics", text: "What's your process for staying current with platform algorithm changes and industry trends? How do you decide what's worth paying attention to versus what's just noise?", intent: "Learning agility, information filtering" },
    { id: 9, round: "Round 2", comp: "copy", text: "Tell me about a time you had to explain marketing metrics to someone who wasn't marketing-savvy. How did you make it meaningful to them?", intent: "Data storytelling, stakeholder communication" },
    { id: 10, round: "Round 3", comp: "culture", text: "Where do you see digital marketing heading in the next 2-3 years, and how are you preparing yourself for those changes?", intent: "Future orientation, proactive learning" },
    { id: 11, round: "Round 3", comp: "culture", text: "Think about the best manager you've ever had. What did they do that brought out your best work?", intent: "Management style fit, self-awareness" },
    { id: 12, round: "Round 3", comp: "culture", text: "We're a growing company, which means things change fast and roles evolve. How do you feel about your responsibilities potentially shifting as we scale?", intent: "Adaptability, ambiguity tolerance" },
    { id: 13, round: "Round 3", comp: "analytics", text: "If you could only focus on three metrics for the next quarter, which would you choose and why?", intent: "Strategic prioritization, business acumen" },
    { id: 14, round: "Round 3", comp: "culture", text: "Describe your ideal work environment. What helps you do your best work, and what tends to drain your energy?", intent: "Culture fit, self-awareness, retention signal" },
    { id: 15, round: "Round 3", comp: "culture", text: "What questions do you have for us?", intent: "Candidate engagement, critical evaluation of opportunity" },
  ];

  const rounds = ["all", "Round 1", "Round 2", "Round 3"];
  const compFilters = [
    { id: "all", label: "All Topics" },
    { id: "analytics", label: "Analytics" },
    { id: "email", label: "Email / CRM" },
    { id: "copy", label: "Copywriting" },
    { id: "pm", label: "Project Mgmt" },
    { id: "culture", label: "Culture & Soft" },
  ];

  const list = isDefault() ? QUESTIONS : genericQuestions();
  const topics = isDefault() ? compFilters : [compFilters[0], ...COMPETENCIES.map(c => ({ id: c.id, label: c.short }))];
  const filtered = list.filter(q =>
    (activeRound === "all" || q.round === activeRound) &&
    (activeComp === "all" || q.comp === activeComp)
  );

  const roundColors = { "Round 1": "#C8A97E", "Round 2": "#7EB5A6", "Round 3": "#9B8EC4" };

const [coachLoading, setCoachLoading] = useState({});
  const [coachOutput, setCoachOutput] = useState({});
  const [sessionContext, setSessionContext] = useState([]);

  const runCoach = async (q) => {
    const note = notes[q.id] || "";
    if (!note.trim()) {
      setCoachOutput(prev => ({ ...prev, [q.id]: "⚠️ Write a candidate answer in the notes field first, then click Analyze." }));
      return;
    }
    setCoachLoading(prev => ({ ...prev, [q.id]: true }));
    setCoachOutput(prev => ({ ...prev, [q.id]: "" }));
    try {
      const response = await aiFetch("/api/claude", {
  method: "POST",
  headers: { 
    "Content-Type": "application/json",
  },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [
  {
    role: "user",
    content: `You are a senior HR consultant evaluating the SAME candidate across multiple interview questions for a ${roleName()} role at HireIQ.

${sessionContext.length > 0 ? `PREVIOUS ANSWERS FROM THIS CANDIDATE:\n${sessionContext.map(s => `Q: "${s.q}"\nA: "${s.a}"`).join("\n\n")}\n\n` : ""}
CURRENT QUESTION: "${q.text}"
Evaluation focus: ${q.intent}
Candidate's answer: "${note}"

Provide:
1. 🟢 GREEN FLAGS (max 2 bullet points)
2. 🔴 RED FLAGS (max 2 bullet points, or "None detected")
3. 💡 SUGGESTED FOLLOW-UP QUESTION
4. ⭐ SCORE SUGGESTION: X/5 with reason
${sessionContext.length > 0 ? "5. 🔗 PATTERN OBSERVED: Any consistency/inconsistency vs previous answers?" : ""}

Max 330 words total.`
  }
]
})
});
      const data = await response.json();
      setCoachOutput(prev => ({ ...prev, [q.id]: data.content?.[0]?.text || "Failed to analyze." }));
    } catch (e) {
      setCoachOutput(prev => ({ ...prev, [q.id]: "Error. Please try again." }));
    }
      setSessionContext(prev => [...prev.slice(-4), { q: q.text.substring(0, 60), a: note.substring(0, 100) }]);
    setCoachLoading(prev => ({ ...prev, [q.id]: false }));
  };
  
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ maxWidth: 900, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <p style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Module 07 — Interview Intelligence</p>
        <h2 style={{ fontFamily: "'Playfair Display', serif", fontSize: "clamp(1.6rem, 4vw, 2.5rem)", color: "var(--n-f0eae0)", fontWeight: 700, margin: "0 0 0.5rem" }}>Question Bank</h2>
        <p style={{ color: "var(--n-888)", fontSize: "0.9rem", lineHeight: 1.6, maxWidth: 700 }}>
          Structured interview questions from the HireIQ framework, mapped by round and competency. Add your notes directly for each question.
        </p>
      </div>

      {/* Filter Round */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        {rounds.map(r => (
          <button key={r} onClick={() => setActiveRound(r)} style={{
            background: activeRound === r ? "#C8A97E" : "var(--n-111)",
            border: `1px solid ${activeRound === r ? "#C8A97E" : "var(--n-2a2a2a)"}`,
            color: activeRound === r ? "#0D0D0D" : "var(--n-666)",
            padding: "0.5rem 1rem", borderRadius: 4, cursor: "pointer",
            fontFamily: "'DM Mono', monospace", fontSize: "0.72rem",
            fontWeight: activeRound === r ? 700 : 400, textTransform: "uppercase"
          }}>{r === "all" ? "All Rounds" : r}</button>
        ))}
      </div>

      {/* Filter Competency */}
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "2rem" }}>
        {topics.map(c => (
          <button key={c.id} onClick={() => setActiveComp(c.id)} style={{
            background: activeComp === c.id ? "var(--n-1a1a1a)" : "transparent",
            border: `1px solid ${activeComp === c.id ? "#C8A97E" : "var(--n-2a2a2a)"}`,
            color: activeComp === c.id ? "#C8A97E" : "var(--n-555)",
            padding: "0.4rem 0.85rem", borderRadius: 20, cursor: "pointer",
            fontFamily: "'DM Mono', monospace", fontSize: "0.68rem"
          }}>{c.label}</button>
        ))}
      </div>

      {/* Question Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
        {filtered.map(q => (
          <motion.div key={q.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            style={{ background: "var(--n-111)", border: "1px solid var(--n-1e1e1e)", borderRadius: 8, padding: "1.5rem" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", marginBottom: "1rem", flexWrap: "wrap" }}>
              <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
                <span style={{ background: `${roundColors[q.round]}20`, color: roundColors[q.round], border: `1px solid ${roundColors[q.round]}40`, padding: "0.25rem 0.6rem", borderRadius: 3, fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", fontWeight: 700 }}>{q.round}</span>
                <span style={{ color: "var(--n-444)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>Q{q.id}</span>
              </div>
            </div>

            <p style={{ color: "var(--n-f0eae0)", fontSize: "0.95rem", lineHeight: 1.6, margin: "0 0 1rem", fontWeight: 500 }}>
              "{q.text}"
            </p>

            <div style={{ background: "var(--n-0a0a0a)", borderLeft: "2px solid var(--n-333)", padding: "0.6rem 0.8rem", marginBottom: "1rem" }}>
              <span style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase" }}>Evaluation Lens: </span>
              <span style={{ color: "var(--n-888)", fontSize: "0.78rem" }}>{q.intent}</span>
            </div>

            <textarea
              value={notes[q.id] || ""}
              onChange={e => setNotes(n => ({ ...n, [q.id]: e.target.value }))}
              placeholder="Paste or type candidate's answer here, then click Analyze Answer below..."
              style={{ background: "var(--n-0d0d0d)", border: "1px solid var(--n-2a2a2a)", borderRadius: 4, color: "var(--n-aaa)", padding: "0.75rem", fontFamily: "'DM Mono', monospace", fontSize: "0.75rem", width: "100%", boxSizing: "border-box", resize: "vertical", minHeight: 80 }}
            />

            {/* B1: AI Coach Button + Output */}
            <div style={{ marginTop: "0.75rem" }}>
              <button
                onClick={() => runCoach(q)}
                disabled={coachLoading[q.id]}
                style={{ background: coachLoading[q.id] ? "var(--n-111)" : "var(--n-0f1a2a)", border: `1px solid ${coachLoading[q.id] ? "var(--n-333)" : "#6BAED6"}`, color: coachLoading[q.id] ? "var(--n-444)" : "#6BAED6", padding: "0.6rem 1rem", borderRadius: 4, cursor: coachLoading[q.id] ? "not-allowed" : "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase" }}
              >
                {coachLoading[q.id] ? "⏳ Analyzing..." : "🤖 Analyze Answer with AI"}
              </button>

              {coachOutput[q.id] && (
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  style={{ marginTop: "0.75rem", background: "var(--n-0a1020)", border: "1px solid #6BAED644", borderRadius: 6, padding: "1.25rem" }}
                >
                  <div style={{ color: "#6BAED6", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem", textTransform: "uppercase", marginBottom: "0.75rem" }}>
                    [ AI COACH ANALYSIS ]
                  </div>
                  <pre style={{ color: "var(--n-ccc)", fontSize: "0.8rem", lineHeight: 1.7, whiteSpace: "pre-wrap", fontFamily: "'DM Mono', monospace", margin: 0 }}>
                    {coachOutput[q.id]}
                  </pre>
                </motion.div>
              )}
              
              </div>
          </motion.div>
        ))}
      </div>

{sessionContext.length > 0 && (
  <div style={{ background: "var(--n-0a1020)", border: "1px solid #6BAED644", borderRadius: 8, padding: "1.25rem", marginBottom: "1rem" }}>
    <div style={{ color: "#6BAED6", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", textTransform: "uppercase", marginBottom: "0.75rem", display: "flex", justifyContent: "space-between" }}>
      <span>[ SESSION MEMORY — {sessionContext.length} answers tracked ]</span>
      <button onClick={() => setSessionContext([])} style={{ background: "transparent", border: "none", color: "#E8835A", cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.65rem" }}>✕ Clear</button>
    </div>
    <div style={{ color: "var(--n-555)", fontFamily: "'DM Mono', monospace", fontSize: "0.7rem", lineHeight: 1.6 }}>
      AI Coach sekarang punya konteks {sessionContext.length} jawaban kandidat ini. Pattern analysis aktif.
    </div>
  </div>
)}
        
      <button onClick={() => window.print()} style={{ width: "100%", marginTop: "2rem", background: "var(--n-1a1a1a)", border: "1px solid var(--n-2a2a2a)", color: "var(--n-888)", padding: "1rem", borderRadius: 4, cursor: "pointer", fontFamily: "'DM Mono', monospace", fontSize: "0.8rem", fontWeight: "bold", textTransform: "uppercase" }}>
        📄 Print / Export Question Bank with Notes
      </button>
    </motion.div>
  );
}
