import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from "recharts";
import {
  MessageSquare, Brain, Handshake, RefreshCw, Sparkles,
  CheckCircle2, AlertTriangle, XCircle, Trophy, Download,
  GitCompare, RotateCcw, Plus, Trash2, ShieldAlert, TrendingUp,
  FlaskConical, Wallet,
} from "lucide-react";
import { COMPETENCIES } from "../data.js";
import { getDecision } from "./getDecision.jsx";
import { ComparisonModal } from "./ComparisonModal.jsx";
import { PDFExportButton } from "./PDFExportButton.jsx";
import { EmailDraftGenerator } from "./EmailDraftGenerator.jsx";

const SOFT_SKILLS = [
  { id: "comm", label: "Communication", short: "Communication", color: "#B39DDB", Icon: MessageSquare },
  { id: "prob", label: "Problem Solving", short: "Problem Solv", color: "#80CBC4", Icon: Brain },
  { id: "culture", label: "Culture Fit", short: "Culture Fit", color: "#FFCC80", Icon: Handshake },
  { id: "adapt", label: "Adaptability", short: "Adaptability", color: "#F48FB1", Icon: RefreshCw },
];

const formatIDR = (value) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);

const csvCell = (val) => `"${String(val ?? "").replace(/"/g, '""')}"`;

export function Calculator({ showToast, fireConfetti, recordEval }) {
  const [candidateName, setCandidateName] = useState("");
  const [expectedSalary, setExpectedSalary] = useState(8000000);
  const [scores, setScores] = useState({});
  const [softScores, setSoftScores] = useState({});
  const [savedCandidates, setSavedCandidates] = useState([]);
  const [showComparison, setShowComparison] = useState(false);

  const downloadCSV = () => {
    if (savedCandidates.length === 0) {
      showToast?.("There is no candidate data to export yet!", "#E8835A");
      return;
    }
    const headers = ["Rank", "Candidate Name", "Weighted Score", "Expected Salary (IDR)", "Recommendation"];
    const rows = [...savedCandidates]
      .sort((a, b) => b.score - a.score)
      .map((c, i) => [
        i + 1,
        c.name || "Anonymous",
        c.score.toFixed(2),
        c.salary,
        c.label,
      ]);
    const csv =
      "\ufeff" +
      [headers.map(csvCell).join(","), ...rows.map((r) => r.map(csvCell).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "hireiq-candidate-shortlist.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast?.("Data successfully downloaded as CSV", "#74C476");
  };

  const decision = getDecision(scores);
  const allCoreFilled = COMPETENCIES.every((c) => scores[c.id] !== undefined);
  const allSoftFilled = SOFT_SKILLS.every((c) => softScores[c.id] !== undefined);
  const allFilled = allCoreFilled && allSoftFilled;

  const coreCount = COMPETENCIES.filter((c) => scores[c.id] !== undefined).length;
  const softCount = SOFT_SKILLS.filter((c) => softScores[c.id] !== undefined).length;

  const radarData = [
    ...COMPETENCIES.map((c) => ({
      subject: c.short,
      Ideal: c.critical ? 4 : 3,
      Candidate: scores[c.id] || 0,
      fullMark: 5,
    })),
    ...SOFT_SKILLS.map((c) => ({
      subject: c.short,
      Ideal: 4,
      Candidate: softScores[c.id] || 0,
      fullMark: 5,
    })),
  ];

  const maxBudget = 10000000;
  let finalDecisionLabel = decision.label;
  let finalDecisionColor = decision.color;
  let salaryNote = "";
  let SalaryStatusIcon = CheckCircle2;

  if (allFilled) {
    if (decision.score >= 4.0) {
      finalDecisionLabel = expectedSalary > maxBudget ? "STRONG HIRE (NEGOTIATE)" : "STRONG HIRE";
      finalDecisionColor = expectedSalary > maxBudget ? "#F4A460" : "#74C476";
      salaryNote =
        expectedSalary > maxBudget
          ? "Exceeds budget. Strong candidate, negotiation required."
          : "Within budget. Excellent ROI.";
      SalaryStatusIcon = expectedSalary > maxBudget ? AlertTriangle : CheckCircle2;
    } else if (decision.score >= 3.0) {
      finalDecisionLabel = expectedSalary > maxBudget ? "TEAM DISCUSSION (OVER BUDGET)" : "MAYBE (TEAM DISCUSSION)";
      finalDecisionColor = "#E8C35A";
      salaryNote =
        expectedSalary > maxBudget
          ? "Over budget for a borderline candidate."
          : "Within budget. Review potential.";
      SalaryStatusIcon = expectedSalary > maxBudget ? AlertTriangle : CheckCircle2;
    } else {
      finalDecisionLabel = "NO HIRE";
      finalDecisionColor = "#E8835A";
      salaryNote = "Does not meet minimum requirements.";
      SalaryStatusIcon = XCircle;
    }
  }

  let breakEven = 0;
  let retention = 0;
  if (allFilled) {
    breakEven = decision.score >= 4.0 ? 3 : decision.score >= 3.0 ? 6 : 12;
    const cultureBonus = softScores.culture ? (softScores.culture / 5) * 20 : 10;
    retention = Math.min(Math.round((decision.score / 5) * 75 + cultureBonus), 98);
  }

  const combinedSkills = [
    ...COMPETENCIES.map((c) => ({ ...c, score: scores[c.id] })),
    ...SOFT_SKILLS.map((c) => ({ ...c, score: softScores[c.id] })),
  ];

  const strengths = allFilled ? combinedSkills.filter((s) => s.score >= 4).map((s) => s.short) : [];
  const weaknesses = allFilled ? combinedSkills.filter((s) => s.score <= 2).map((s) => s.short) : [];

  const handleSaveCandidate = () => {
    if (!allFilled) return;
    recordEval?.(decision.score, finalDecisionLabel);
    if (decision.score >= 4.0) {
      fireConfetti?.();
      showToast?.("STRONG HIRE saved to shortlist!", "#74C476");
    } else if (decision.score >= 3.5) {
      showToast?.("Candidate saved to comparison pool", "#C8A97E");
    } else {
      showToast?.("Candidate saved — review recommended", "#E8C35A");
    }
    setSavedCandidates((prev) => [
      ...prev,
      {
        name: candidateName.trim() || "Anonymous",
        salary: expectedSalary,
        score: decision.score,
        label: finalDecisionLabel,
        color: finalDecisionColor,
        scores: { ...scores },
        softScores: { ...softScores },
      },
    ]);
    setCandidateName("");
    setExpectedSalary(8000000);
    setScores({});
    setSoftScores({});
  };

  const resetForm = () => {
    setCandidateName("");
    setExpectedSalary(8000000);
    setScores({});
    setSoftScores({});
  };

  const iconRow = { display: "inline-flex", alignItems: "center", gap: 6 };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 1120, margin: "0 auto" }}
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
          Module 01 — Core Evaluation
        </p>
        <h2
          style={{
            fontFamily: "var(--font-display)",
            fontSize: "clamp(1.7rem, 4vw, 2.5rem)",
            color: "var(--n-f0eae0)",
            fontWeight: 600,
            letterSpacing: "-0.02em",
            margin: 0,
          }}
        >
          Candidate Fit &amp; Value Calculator
        </h2>
      </div>

      {/* Top Candidate Profile & Salary Card */}
      <div
        className="pd-card"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "1.5rem",
          marginBottom: "1.5rem",
          alignItems: "end",
        }}
      >
        <div className="pd-field">
          <label
            htmlFor="calc-candidate-name"
            style={{
              color: "var(--n-999)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              letterSpacing: "0.1em",
              textTransform: "uppercase",
            }}
          >
            Candidate Full Name
          </label>
          <input
            id="calc-candidate-name"
            value={candidateName}
            onChange={(e) => setCandidateName(e.target.value)}
            placeholder="e.g. Nadia Pratama"
            style={{
              background: "var(--n-0d0d0d)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              color: "var(--n-f0eae0)",
              padding: "0.75rem 1rem",
              fontFamily: "var(--font-sans)",
              fontSize: "0.9rem",
              width: "100%",
            }}
          />
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "0.55rem" }}>
            <label
              htmlFor="calc-salary"
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
              }}
            >
              Expected Monthly Salary
            </label>
            <span
              style={{
                color: expectedSalary > maxBudget ? "var(--warn-fg)" : "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
                fontSize: "0.92rem",
                fontWeight: 600,
              }}
            >
              {formatIDR(expectedSalary)}
            </span>
          </div>
          <input
            id="calc-salary"
            type="range"
            min="4000000"
            max="20000000"
            step="500000"
            value={expectedSalary}
            onChange={(e) => setExpectedSalary(Number(e.target.value))}
            style={{ width: "100%", accentColor: "var(--gold)", cursor: "pointer" }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.66rem", color: "var(--n-888)", fontFamily: "var(--font-mono)", marginTop: 4 }}>
            <span>Rp 4M</span>
            <span>Budget cap: {formatIDR(maxBudget)}</span>
            <span>Rp 20M</span>
          </div>
        </div>
      </div>

      {/* Main Two-Column Grid */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "1.5rem", alignItems: "flex-start" }}>
        {/* Left: Sliders */}
        <div style={{ flex: "1 1 460px", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {/* Hard Skills */}
          <div className="pd-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", gap: 12 }}>
              <h3
                style={{
                  color: "var(--n-f0eae0)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                Technical Competencies
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="pd-progress" style={{ width: 68 }}>
                  <span style={{ width: `${(coreCount / COMPETENCIES.length) * 100}%`, background: allCoreFilled ? "var(--ok-fg)" : undefined }} />
                </div>
                <span className="pd-badge" data-dot="false" data-tone={allCoreFilled ? "success" : "gold"}>
                  {coreCount}/{COMPETENCIES.length}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.1rem" }}>
              {COMPETENCIES.map((c) => {
                const val = scores[c.id];
                return (
                  <div
                    key={c.id}
                    style={{
                      padding: "0.85rem",
                      borderRadius: 12,
                      background: "var(--surface-glass)",
                      border: `1px solid ${val !== undefined ? "var(--gold-border)" : "var(--border-subtle)"}`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                      <span style={{ color: "var(--n-f0eae0)", fontSize: "0.8rem", fontWeight: 500 }}>
                        {c.icon} {c.short}
                      </span>
                      <span
                        style={{
                          color: val !== undefined ? c.color : "var(--n-666)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                        }}
                      >
                        {val ?? "—"}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="1"
                      aria-label={c.short}
                      value={val || 0}
                      onChange={(e) => setScores({ ...scores, [c.id]: parseInt(e.target.value, 10) })}
                      style={{ width: "100%", accentColor: c.color, cursor: "pointer" }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* Soft Skills */}
          <div className="pd-card">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.25rem", gap: 12 }}>
              <h3
                style={{
                  color: "var(--n-f0eae0)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "0.9rem",
                  fontWeight: 600,
                  margin: 0,
                }}
              >
                Culture Fit &amp; Soft Skills
              </h3>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="pd-progress" style={{ width: 68 }}>
                  <span style={{ width: `${(softCount / SOFT_SKILLS.length) * 100}%`, background: allSoftFilled ? "var(--ok-fg)" : undefined }} />
                </div>
                <span className="pd-badge" data-dot="false" data-tone={allSoftFilled ? "success" : "gold"}>
                  {softCount}/{SOFT_SKILLS.length}
                </span>
              </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "1.1rem" }}>
              {SOFT_SKILLS.map(({ id, short, color, Icon }) => {
                const val = softScores[id];
                return (
                  <div
                    key={id}
                    style={{
                      padding: "0.85rem",
                      borderRadius: 12,
                      background: "var(--surface-glass)",
                      border: `1px solid ${val !== undefined ? "var(--gold-border)" : "var(--border-subtle)"}`,
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "0.45rem" }}>
                      <span style={{ ...iconRow, color: "var(--n-f0eae0)", fontSize: "0.8rem", fontWeight: 500 }}>
                        <Icon size={14} style={{ color }} />
                        <span>{short}</span>
                      </span>
                      <span
                        style={{
                          color: val !== undefined ? color : "var(--n-666)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.82rem",
                          fontWeight: 700,
                        }}
                      >
                        {val ?? "—"}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="5"
                      step="1"
                      aria-label={short}
                      value={val || 0}
                      onChange={(e) => setSoftScores({ ...softScores, [id]: parseInt(e.target.value, 10) })}
                      style={{ width: "100%", accentColor: color, cursor: "pointer" }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Radar & Decision */}
        <div style={{ flex: "1 1 420px", display: "flex", flexDirection: "column", gap: "1.25rem" }}>
          {/* Radar Chart Card */}
          <div className="pd-card" style={{ height: 340, display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
              <span style={{ fontSize: "0.82rem", fontWeight: 600, color: "var(--n-f0eae0)" }}>
                Competency Radar
              </span>
              <span style={{ fontSize: "0.7rem", color: "var(--n-999)", fontFamily: "var(--font-mono)" }}>
                Candidate vs Ideal
              </span>
            </div>
            <div style={{ flex: 1, minHeight: 0 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="66%" data={radarData}>
                  <PolarGrid stroke="var(--border-strong)" />
                  <PolarAngleAxis
                    dataKey="subject"
                    tick={{ fill: "var(--n-999)", fontSize: 10, fontFamily: "var(--font-mono)" }}
                  />
                  <PolarRadiusAxis angle={30} domain={[0, 5]} tick={false} axisLine={false} tickLine={false} />
                  <Radar name="Ideal Target" dataKey="Ideal" stroke="var(--n-666)" fill="var(--n-666)" fillOpacity={0.12} />
                  <Radar name="Candidate Eval" dataKey="Candidate" stroke="#C8A97E" fill="#C8A97E" fillOpacity={0.55} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--surface-elevated)",
                      border: "1px solid var(--gold-border)",
                      borderRadius: 10,
                      color: "var(--n-f0eae0)",
                      fontSize: "0.8rem",
                    }}
                  />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Decision Card */}
          <motion.div
            className="pd-card"
            animate={{ borderColor: allFilled ? finalDecisionColor : "var(--border-subtle)" }}
            style={{ textAlign: "center", borderWidth: 1.5 }}
          >
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                letterSpacing: "0.12em",
                textTransform: "uppercase",
              }}
            >
              Final Recommendation
            </div>
            <div
              style={{
                color: allFilled ? finalDecisionColor : "var(--n-666)",
                fontFamily: "var(--font-mono)",
                fontVariantNumeric: "tabular-nums",
                fontSize: "2.8rem",
                fontWeight: 700,
                lineHeight: 1.15,
                margin: "0.45rem 0",
              }}
            >
              {allFilled ? decision.score.toFixed(2) : "—"}
            </div>
            <div
              style={{
                background: allFilled ? `${finalDecisionColor}18` : "var(--surface-glass)",
                border: `1px solid ${allFilled ? `${finalDecisionColor}44` : "var(--border-subtle)"}`,
                display: "inline-block",
                padding: "0.45rem 1.05rem",
                borderRadius: 99,
                color: allFilled ? finalDecisionColor : "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.78rem",
                fontWeight: 700,
                letterSpacing: "0.04em",
              }}
            >
              {allFilled ? finalDecisionLabel : "Awaiting Evaluation Input"}
            </div>

            {/* Automated Candidate Analysis */}
            <div
              style={{
                fontSize: "0.8rem",
                color: "var(--n-aaa)",
                lineHeight: 1.6,
                textAlign: "left",
                marginTop: "1.25rem",
                padding: "1rem 1.15rem",
                background: "var(--surface-glass)",
                borderRadius: 12,
                border: "1px solid var(--border-subtle)",
              }}
            >
              {!allFilled ? (
                <div style={{ ...iconRow, color: "var(--n-999)", fontSize: "0.78rem" }}>
                  <Sparkles size={14} style={{ color: "var(--gold)" }} />
                  <span>Complete all hard &amp; soft skill sliders to generate analysis.</span>
                </div>
              ) : (
                <div style={{ display: "grid", gap: 8 }}>
                  <div style={{ color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.68rem", letterSpacing: "0.08em", textTransform: "uppercase", paddingBottom: 6, borderBottom: "1px solid var(--border-subtle)" }}>
                    Automated Candidate Analysis
                  </div>
                  <div>
                    <strong style={{ color: "var(--n-f0eae0)" }}>Profile:</strong>{" "}
                    {candidateName || "Anonymous Candidate"}
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <TrendingUp size={14} color="var(--ok-fg)" style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>
                      <strong style={{ color: "var(--ok-fg)" }}>Core Strengths:</strong>{" "}
                      {strengths.length > 0 ? strengths.join(", ") : "None identified."}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <ShieldAlert size={14} color="var(--warn-fg)" style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>
                      <strong style={{ color: "var(--warn-fg)" }}>Areas to Improve:</strong>{" "}
                      {weaknesses.length > 0 ? weaknesses.join(", ") : "Solid across all dimensions."}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                    <Wallet size={14} color={expectedSalary > maxBudget ? "var(--warn-fg)" : "var(--ok-fg)"} style={{ marginTop: 3, flexShrink: 0 }} />
                    <span>
                      <strong style={{ color: expectedSalary > maxBudget ? "var(--warn-fg)" : "var(--ok-fg)" }}>
                        Comp. Analysis:
                      </strong>{" "}
                      {salaryNote}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Predictive ROI */}
            {allFilled && (
              <div
                style={{
                  background: "var(--surface-glass)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: 12,
                  padding: "1rem",
                  marginTop: "0.85rem",
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "1rem",
                  textAlign: "left",
                }}
              >
                <div style={{ borderRight: "1px solid var(--border-subtle)", paddingRight: "0.75rem" }}>
                  <div style={{ color: "var(--n-999)", fontSize: "0.66rem", textTransform: "uppercase", fontFamily: "var(--font-mono)" }}>
                    Est. Break-Even
                  </div>
                  <div style={{ color: "var(--gold)", fontSize: "1.5rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                    {breakEven}{" "}
                    <span style={{ fontSize: "0.76rem", fontWeight: 500, color: "var(--n-999)" }}>
                      Months
                    </span>
                  </div>
                </div>
                <div>
                  <div style={{ color: "var(--n-999)", fontSize: "0.66rem", textTransform: "uppercase", fontFamily: "var(--font-mono)" }}>
                    1-Year Retention
                  </div>
                  <div style={{ color: "var(--ok-fg)", fontSize: "1.5rem", fontWeight: 700, fontFamily: "var(--font-mono)" }}>
                    {retention}
                    <span style={{ fontSize: "0.95rem", fontWeight: 500, color: "var(--n-999)" }}>%</span>
                  </div>
                </div>
              </div>
            )}

            {/* Email Draft & PDF Export */}
            {allFilled && (
              <>
                <EmailDraftGenerator
                  candidateName={candidateName}
                  decision={finalDecisionLabel}
                  decisionColor={finalDecisionColor}
                  score={decision.score}
                  salary={expectedSalary}
                  strengths={strengths}
                  weaknesses={COMPETENCIES.map((c) => ({ ...c, score: scores[c.id] }))
                    .filter((s) => s.score <= 2)
                    .map((s) => s.short)}
                />
                <PDFExportButton
                  label="Export Professional PDF Report"
                  type="Candidate Evaluation"
                  data={{
                    name: candidateName,
                    score: decision.score,
                    grade: decision.grade,
                    label: finalDecisionLabel,
                    salary: expectedSalary,
                    breakEven,
                    retention,
                    allSkills: combinedSkills,
                    competencies: COMPETENCIES.map((c) => ({ ...c, score: scores[c.id] })),
                  }}
                />
              </>
            )}

            {/* Primary Save & Reset Buttons */}
            <button
              type="button"
              onClick={handleSaveCandidate}
              disabled={!allFilled}
              style={{
                width: "100%",
                marginTop: "0.85rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
                padding: "0.82rem 1rem",
                borderRadius: 12,
                border: allFilled ? 0 : "1px solid var(--border-subtle)",
                background: allFilled ? "linear-gradient(125deg, #c8a97e, #ebd2aa)" : "transparent",
                color: allFilled ? "#141210" : "var(--n-666)",
                cursor: allFilled ? "pointer" : "not-allowed",
                fontFamily: "var(--font-sans)",
                fontSize: "0.85rem",
                fontWeight: 700,
              }}
            >
              <Plus size={16} strokeWidth={2.3} />
              <span>Save &amp; Compare Next Candidate</span>
            </button>

            <button
              type="button"
              onClick={resetForm}
              style={{
                width: "100%",
                marginTop: "0.5rem",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 7,
                padding: "0.7rem 1rem",
                borderRadius: 10,
                background: "transparent",
                border: "1px solid var(--border-subtle)",
                color: "var(--n-999)",
                cursor: "pointer",
                fontFamily: "var(--font-sans)",
                fontSize: "0.8rem",
                fontWeight: 500,
              }}
            >
              <RotateCcw size={14} />
              <span>Reset Without Saving</span>
            </button>
          </motion.div>
        </div>
      </div>

      {/* Candidate Shortlist Pool */}
      {savedCandidates.length > 0 && (
        <div className="pd-card" style={{ marginTop: "2.25rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: "1.25rem" }}>
            <div>
              <div style={{ color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase" }}>
                Comparison Pool
              </div>
              <h3 style={{ color: "var(--n-f0eae0)", fontFamily: "var(--font-display)", fontSize: "1.45rem", margin: "0.2rem 0 0" }}>
                Candidate Shortlist
              </h3>
            </div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <button
                type="button"
                onClick={() => setShowComparison(true)}
                disabled={savedCandidates.length < 2}
                style={{
                  ...iconRow,
                  background: savedCandidates.length >= 2 ? "var(--gold-soft)" : "transparent",
                  border: `1px solid ${savedCandidates.length >= 2 ? "var(--gold-border)" : "var(--border-subtle)"}`,
                  color: savedCandidates.length >= 2 ? "var(--gold)" : "var(--n-666)",
                  padding: "0.55rem 0.95rem",
                  borderRadius: 10,
                  cursor: savedCandidates.length >= 2 ? "pointer" : "not-allowed",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                <GitCompare size={14} />
                <span>Compare Head-to-Head</span>
              </button>
              <button
                type="button"
                onClick={downloadCSV}
                style={{
                  ...iconRow,
                  background: "var(--info-bg)",
                  border: "1px solid var(--info-bd)",
                  color: "var(--info-fg)",
                  padding: "0.55rem 0.95rem",
                  borderRadius: 10,
                  cursor: "pointer",
                  fontSize: "0.78rem",
                  fontWeight: 600,
                }}
              >
                <Download size={14} />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setSavedCandidates([])}
                style={{
                  ...iconRow,
                  background: "transparent",
                  border: "1px solid var(--border-subtle)",
                  color: "var(--n-999)",
                  padding: "0.55rem 0.85rem",
                  borderRadius: 10,
                  cursor: "pointer",
                  fontSize: "0.78rem",
                }}
              >
                <Trash2 size={14} />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.84rem", fontVariantNumeric: "tabular-nums" }}>
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  {["Rank", "Candidate", "Weighted Score", "Expected Salary", "Recommendation"].map((h) => (
                    <th
                      key={h}
                      style={{
                        color: "var(--n-999)",
                        textAlign: "left",
                        padding: "0.7rem 0.9rem",
                        textTransform: "uppercase",
                        fontSize: "0.68rem",
                        letterSpacing: "0.06em",
                        fontWeight: 600,
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {[...savedCandidates]
                  .sort((a, b) => b.score - a.score)
                  .map((c, i) => (
                    <tr
                      key={`${c.name}-${i}`}
                      style={{
                        borderBottom: "1px solid var(--border-subtle)",
                        background: i === 0 ? "var(--gold-soft)" : "transparent",
                      }}
                    >
                      <td style={{ padding: "0.85rem 0.9rem", fontFamily: "var(--font-mono)", fontWeight: 700, color: i === 0 ? "var(--gold)" : "var(--n-999)" }}>
                        <span style={iconRow}>
                          {i === 0 && <Trophy size={14} style={{ color: "var(--gold)" }} />}
                          #{i + 1}
                        </span>
                      </td>
                      <td style={{ padding: "0.85rem 0.9rem", color: "var(--n-f0eae0)", fontWeight: i === 0 ? 700 : 500 }}>
                        {c.name}
                      </td>
                      <td style={{ padding: "0.85rem 0.9rem", fontFamily: "var(--font-mono)" }}>
                        <span style={{ color: c.color, fontSize: "1rem", fontWeight: 700 }}>{c.score.toFixed(2)}</span>
                        <span style={{ color: "var(--n-888)", fontSize: "0.72rem" }}> / 5.00</span>
                      </td>
                      <td style={{ padding: "0.85rem 0.9rem", color: "var(--n-aaa)", fontFamily: "var(--font-mono)" }}>
                        {formatIDR(c.salary)}
                      </td>
                      <td style={{ padding: "0.85rem 0.9rem" }}>
                        <span
                          style={{
                            background: `${c.color}18`,
                            border: `1px solid ${c.color}44`,
                            color: c.color,
                            padding: "0.28rem 0.65rem",
                            borderRadius: 99,
                            fontSize: "0.68rem",
                            fontWeight: 700,
                            fontFamily: "var(--font-mono)",
                          }}
                        >
                          {c.label}
                        </span>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Competency Comparison Bar Chart */}
      {savedCandidates.length >= 2 && (
        <div className="pd-card" style={{ marginTop: "1.5rem" }}>
          <div style={{ color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1.25rem", paddingBottom: "0.5rem", borderBottom: "1px solid var(--border-subtle)" }}>
            Competency Comparison Chart
          </div>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart
              data={COMPETENCIES.map((c) => ({
                name: c.short,
                ...Object.fromEntries(
                  savedCandidates.map((cand, i) => [
                    `${cand.name.split(" ")[0]} #${i + 1}`,
                    cand.scores[c.id] || 0,
                  ])
                ),
              }))}
              margin={{ top: 5, right: 10, left: -20, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-subtle)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: "var(--n-999)", fontSize: 10, fontFamily: "var(--font-mono)" }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 5]} tick={{ fill: "var(--n-888)", fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--surface-elevated)",
                  border: "1px solid var(--gold-border)",
                  borderRadius: 10,
                  fontSize: "0.78rem",
                  color: "var(--n-f0eae0)",
                }}
              />
              <Legend wrapperStyle={{ fontSize: "0.75rem" }} />
              {savedCandidates.map((cand, i) => (
                <Bar
                  key={i}
                  dataKey={`${cand.name.split(" ")[0]} #${i + 1}`}
                  fill={["#C8A97E", "#74C476", "#6BAED6", "#9B8EC4", "#E8835A"][i % 5]}
                  radius={[4, 4, 0, 0]}
                />
              ))}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Science Reference */}
      <div className="pd-card" style={{ marginTop: "1.5rem" }}>
        <div style={{ ...iconRow, color: "var(--gold)", fontFamily: "var(--font-mono)", fontSize: "0.72rem", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "1.25rem", width: "100%", paddingBottom: "0.6rem", borderBottom: "1px solid var(--border-subtle)" }}>
          <FlaskConical size={14} />
          <span>Science Reference — Validity Coefficients (Schmidt &amp; Hunter, 2016)</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))", gap: "0.85rem" }}>
          {[
            { method: "Work Sample Tests", coef: 0.54, color: "#74C476", note: "Used in Round 2" },
            { method: "Structured Interview", coef: 0.51, color: "#C8A97E", note: "All 3 rounds" },
            { method: "Cognitive Ability", coef: 0.51, color: "#9B8EC4", note: "Case study proxy" },
            { method: "Resume Screening", coef: 0.18, color: "#E8C35A", note: "Baseline only" },
            { method: "Years of Experience", coef: 0.16, color: "#E8835A", note: "Not predictive" },
            { method: "Reference Checks", coef: 0.26, color: "#6BAED6", note: "Supplementary" },
          ].map((d) => (
            <div
              key={d.method}
              style={{
                background: "var(--surface-glass)",
                border: "1px solid var(--border-subtle)",
                borderRadius: 12,
                padding: "1rem",
                textAlign: "center",
              }}
            >
              <div style={{ color: d.color, fontFamily: "var(--font-mono)", fontSize: "1.75rem", fontWeight: 700 }}>
                {d.coef}
              </div>
              <div style={{ color: "var(--n-f0eae0)", fontSize: "0.8rem", fontWeight: 600, margin: "0.3rem 0 0.2rem" }}>
                {d.method}
              </div>
              <div style={{ color: "var(--n-999)", fontFamily: "var(--font-mono)", fontSize: "0.66rem" }}>
                {d.note}
              </div>
              <div className="pd-progress" style={{ marginTop: "0.7rem" }}>
                <span style={{ width: `${d.coef * 100}%`, background: d.color }} />
              </div>
            </div>
          ))}
        </div>
        <p style={{ marginTop: "1rem", marginBottom: 0, color: "var(--n-888)", fontFamily: "var(--font-mono)", fontSize: "0.66rem", textAlign: "center" }}>
          Validity coefficient = correlation between selection method and actual job performance (0 = none, 1 = perfect)
        </p>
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
