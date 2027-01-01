/* ─────────────── UTILS ─────────────── */
function esc(val) {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function fmtScore(val) {
  const n = Number(val);
  return Number.isFinite(n) ? n.toFixed(2) : "—";
}

function fmtIDR(val) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val) || 0);
}

function fmtPct(val) {
  const n = Number(val);
  return Number.isFinite(n) ? `${Math.round(n)}%` : "—";
}

function bar(pct) {
  const clamped = Math.max(0, Math.min(100, Number(pct) || 0));
  return `<div class="bar-wrap"><div class="bar-fill" style="width:${clamped}%"></div></div>`;
}

/* ─────────────── SECTION BUILDERS ─────────────── */
function kpiGrid(items) {
  const safe = Array.isArray(items) ? items : [];
  return `<div class="kpi-grid">${safe
    .map(
      (k) =>
        `<div class="kpi"><div class="kpi-val">${esc(k.val ?? "—")}</div><div class="kpi-label">${esc(k.label ?? "")}</div></div>`
    )
    .join("")}</div>`;
}

function row(label, value) {
  return `<div class="row"><span>${esc(label)}</span><span>${value}</span></div>`;
}

function section(title, body) {
  return `<div class="section"><div class="section-title">${esc(title)}</div>${body}</div>`;
}

function decisionBox({ overline, title, score, tag }) {
  return `<div class="decision-box">
    ${overline ? `<div style="font-size:0.7rem;text-transform:uppercase;color:#888;margin-bottom:8px;">${esc(overline)}</div>` : ""}
    ${title ? `<div style="font-family:'Playfair Display',serif;font-size:1.5rem;font-weight:700;">${esc(title)}</div>` : ""}
    <div class="decision-score">${esc(score ?? "—")}</div>
    ${tag ? `<div class="tag">${esc(tag)}</div>` : ""}
  </div>`;
}

/* ─────────────── REPORT: CANDIDATE EVALUATION ─────────────── */
function candidateEvaluation(data) {
  const allSkills = Array.isArray(data.allSkills) ? data.allSkills : [];
  const strengths =
    allSkills.filter((s) => s.score >= 4).map((s) => esc(s.short)).join(", ") || "None";
  const weaknesses =
    allSkills.filter((s) => s.score <= 2).map((s) => esc(s.short)).join(", ") || "None";
  const scoreText = fmtScore(data.score);
  const competencies = Array.isArray(data.competencies) ? data.competencies : [];

  const breakdown = competencies
    .map((c) => {
      const sc = Math.max(0, Math.min(5, Number(c.score) || 0));
      const critLabel = c.critical
        ? ` <span style="color:#9c7a49;font-weight:700;">· Required</span>`
        : "";
      return (
        row(`${esc(c.short)}${critLabel}`, `<strong>${sc}/5</strong>`) +
        bar((sc / 5) * 100)
      );
    })
    .join("");

  return [
    kpiGrid([
      { val: scoreText, label: "Weighted Score" },
      { val: data.grade || "—", label: "Grade" },
      { val: `${Number(data.breakEven ?? 0) || "—"}mo`, label: "Break-Even" },
    ]),
    decisionBox({
      overline: "Candidate",
      title: data.name || "Anonymous",
      score: scoreText,
      tag: data.label || "—",
    }),
    section(
      "Competency Breakdown",
      breakdown || `<p style="color:#888;">No competencies scored.</p>`
    ),
    section(
      "Strengths &amp; Improvements",
      [
        row("Core Strengths", `<span style="color:#2D7D32;font-weight:600;">${strengths}</span>`),
        row("Areas to Improve", `<span style="color:#C62828;font-weight:600;">${weaknesses}</span>`),
        row("Expected Salary", `<strong>${fmtIDR(data.salary)}/mo</strong>`),
        row("Est. Retention", `<strong>${esc(data.retention ?? "—")}%</strong>`),
      ].join("")
    ),
  ].join("");
}

/* ─────────────── REPORT: PIPELINE INTELLIGENCE ─────────────── */
function pipelineIntelligence(data) {
  const avg = Number(data.avgScore) || 0;
  const insight =
    avg >= 4.0
      ? `Excellent talent pool. Average score ${fmtScore(avg)}/5.00 indicates high-quality sourcing.`
      : avg >= 3.0
        ? `Average pool quality. Score ${fmtScore(avg)}/5.00. Consider raising the sourcing bar.`
        : `Weak talent pool. Average ${fmtScore(avg)}/5.00. Pipeline needs urgent attention.`;

  return [
    kpiGrid([
      { val: Number(data.total) || 0, label: "Total Evaluated" },
      { val: fmtScore(avg), label: "Avg Score" },
      { val: fmtPct(data.hireRate), label: "Strong Hire Rate" },
    ]),
    section(
      "Pipeline Health",
      [
        row("Strong Hires", `<span style="font-weight:700;color:#2D7D32;">${Number(data.strongHires) || 0}</span>`),
        row("Under Review", `<strong>${Number(data.maybeHires) || 0}</strong>`),
        row("Rejected", `<span style="font-weight:700;color:#C62828;">${Number(data.noHires) || 0}</span>`),
      ].join("")
    ),
    section(
      "Insight",
      `<p style="font-size:0.84rem;line-height:1.7;color:#444;">${esc(insight)}</p>`
    ),
  ].join("");
}

/* ─────────────── REPORT: D&I IMPACT ─────────────── */
function diImpact(data) {
  const profit = Number(data.profitBoost) || 0;
  const metrics = Array.isArray(data.metrics) ? data.metrics : [];

  const metricRows = metrics
    .map((m) => {
      const isMet = Number(m.val) >= Number(m.target);
      const tone = isMet ? "#2D7D32" : "#C62828";
      return (
        row(
          m.label,
          `<span style="color:${tone};font-weight:700;">${m.val}% / ${m.target}%</span>`
        ) + bar((Number(m.val) / 100) * 100)
      );
    })
    .join("");

  return [
    kpiGrid([
      { val: `+${profit}%`, label: "Profitability Boost" },
      { val: data.riskLevel || "—", label: "Innovation Risk" },
      { val: metrics.length, label: "Metrics Tracked" },
    ]),
    decisionBox({
      overline: "HireIQ Impact Score",
      title: data.summary || "D&I Analysis",
      score: `+${profit}%`,
      tag: data.riskLevel || "—",
    }),
    section(
      "Metrics Breakdown",
      metricRows || `<p style="color:#888;">No metrics provided.</p>`
    ),
    section(
      "Research",
      `<p style="font-size:0.82rem;line-height:1.7;color:#444;">${esc(
        data.research ||
          "Companies with diverse executive teams are 33% more likely to outperform on profitability (McKinsey, 2023). Blind resume screening eliminates name-bias — identical resumes with favored names get 50% more callbacks (Bertrand & Mullainathan, 2004)."
      )}</p>`
    ),
  ].join("");
}

/* ─────────────── REPORT: ONBOARDING PLAN ─────────────── */
function onboardingPlan(data) {
  const tasks = Array.isArray(data.tasks) ? data.tasks : [];
  const done = tasks.filter((t) => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  const phaseMap = new Map();
  tasks.forEach((t) => {
    const phase = t.phase || "General";
    if (!phaseMap.has(phase)) phaseMap.set(phase, []);
    phaseMap.get(phase).push(t);
  });

  const phaseSections = Array.from(phaseMap.entries())
    .map(([phase, items]) => {
      const rows = items
        .map((t) =>
          row(
            `[${t.done ? "✓" : "  "}] ${t.task}`,
            `<span style="color:#888;font-size:0.78rem;">${esc(t.owner)} · ${esc(t.deliverable)}</span>`
          )
        )
        .join("");
      return section(phase, rows);
    })
    .join("");

  return [
    kpiGrid([
      { val: data.employee || "New Hire", label: "Employee" },
      { val: `${done}/${tasks.length}`, label: "Tasks Done" },
      { val: `${pct}%`, label: "Progress" },
    ]),
    decisionBox({
      overline: "Onboarding Status",
      title: data.employee || "New Hire",
      score: `${pct}%`,
      tag: data.status || "—",
    }),
    phaseSections || `<p style="color:#888;">No onboarding tasks yet.</p>`,
    data.blocker
      ? section(
          "Active Blocker",
          `<p style="font-size:0.84rem;line-height:1.7;color:#444;">${esc(data.blocker)}</p>`
        )
      : "",
  ].join("");
}

/* ─────────────── REPORT: QUESTION BANK SESSION ─────────────── */
function questionBankSession(data) {
  const items = Array.isArray(data.items) ? data.items : [];
  const answered = items.filter((i) => i.note?.trim()).length;
  const scored = items.filter((i) => Number(i.score) > 0).length;

  const rows = items
    .filter((i) => i.note?.trim() || Number(i.score) > 0)
    .map((i) => {
      const q = String(i.question || "").slice(0, 60);
      const suffix = String(i.question || "").length > 60 ? "…" : "";
      return row(
        `Q${i.id} (${i.round}): ${q}${suffix}`,
        `<span style="color:#9c7a49;font-weight:700;">${
          Number(i.score) > 0 ? `${i.score}/5` : "—"
        }</span>`
      );
    })
    .join("");

  return [
    kpiGrid([
      { val: data.role || "—", label: "Role" },
      { val: `${answered}/${items.length}`, label: "Answered" },
      { val: data.avgScore || "—", label: "Avg Score" },
    ]),
    section(
      "Session Summary",
      [
        row("Total Questions", `<strong>${items.length}</strong>`),
        row("Answered", `<strong>${answered}</strong>`),
        row("Scored", `<strong>${scored}</strong>`),
      ].join("")
    ),
    section(
      "Question Responses",
      rows || `<p style="color:#888;">No responses recorded yet.</p>`
    ),
  ].join("");
}

/* ─────────────── MAIN DISPATCHER ─────────────── */
export function buildPrintContent(data, type) {
  if (!data || typeof data !== "object") {
    return `<p style="color:#888;text-align:center;padding:2rem;">No data available for this report.</p>`;
  }

  try {
    switch (type) {
      case "Candidate Evaluation":
        return candidateEvaluation(data);
      case "Pipeline Intelligence":
        return pipelineIntelligence(data);
      case "D&I Impact":
        return diImpact(data);
      case "Onboarding Plan":
        return onboardingPlan(data);
      case "Question Bank Session":
        return questionBankSession(data);
      default:
        return `<p style="color:#888;text-align:center;padding:2rem;">Unknown report type: ${esc(
          type
        )}</p>`;
    }
  } catch (e) {
    console.error("[buildPrintContent] Error:", e);
    return `<p style="color:#C62828;text-align:center;padding:2rem;">Gagal membuat laporan. Coba lagi.</p>`;
  }
}

/* ─────────────── RE-EXPORT HELPERS ─────────────── */
export { esc, fmtScore, fmtIDR, fmtPct };
