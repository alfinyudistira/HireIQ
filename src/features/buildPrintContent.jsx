

export function buildPrintContent(data, type) {
  if (type === "Candidate Evaluation" && data) {
    const allSkills = data.allSkills || [];
    const strengths = allSkills.filter(s => s.score >= 4).map(s => s.short).join(", ") || "None";
    const weaknesses = allSkills.filter(s => s.score <= 2).map(s => s.short).join(", ") || "None";
    return `
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-val">${data.score?.toFixed(2)}</div><div class="kpi-label">Weighted Score</div></div>
        <div class="kpi"><div class="kpi-val">${data.grade || "—"}</div><div class="kpi-label">Grade</div></div>
        <div class="kpi"><div class="kpi-val">${data.breakEven || "—"}mo</div><div class="kpi-label">Break-Even</div></div>
      </div>
      <div class="decision-box">
        <div style="font-size:0.7rem;text-transform:uppercase;color:#888;margin-bottom:8px;">Candidate</div>
        <div style="font-family:'Playfair Display',serif;font-size:1.5rem;font-weight:700;">${data.name || "Anonymous"}</div>
        <div class="decision-score">${data.score?.toFixed(2)}</div>
        <div class="tag">${data.label || "—"}</div>
      </div>
      <div class="section">
        <div class="section-title">Competency Breakdown</div>
        ${(data.competencies || []).map(c => `
          <div class="row">
            <span>${c.icon} ${c.short} ${c.critical ? "★" : ""}</span>
            <span style="font-weight:700;">${c.score || 0}/5</span>
          </div>
          <div class="bar-wrap"><div class="bar-fill" style="width:${((c.score||0)/5)*100}%"></div></div>
        `).join("")}
      </div>
      <div class="section">
        <div class="section-title">Strengths & Improvements</div>
        <div class="row"><span>💪 Core Strengths</span><span>${strengths}</span></div>
        <div class="row"><span>⚠️ Areas to Improve</span><span>${weaknesses}</span></div>
        <div class="row"><span>💰 Expected Salary</span><span>${new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(data.salary || 0)}/mo</span></div>
        <div class="row"><span>📈 Est. Retention</span><span>${data.retention || "—"}%</span></div>
      </div>
    `;
  }

  if (type === "Pipeline Intelligence" && data) {
    return `
      <div class="kpi-grid">
        <div class="kpi"><div class="kpi-val">${data.total || 0}</div><div class="kpi-label">Total Evaluated</div></div>
        <div class="kpi"><div class="kpi-val">${data.avgScore || 0}</div><div class="kpi-label">Avg Score</div></div>
        <div class="kpi"><div class="kpi-val">${data.hireRate || 0}%</div><div class="kpi-label">Strong Hire Rate</div></div>
      </div>
      <div class="section">
        <div class="section-title">Pipeline Health</div>
        <div class="row"><span>✅ Strong Hires</span><span style="font-weight:700;color:#2D7D32">${data.strongHires || 0}</span></div>
        <div class="row"><span>⚖️ Under Review</span><span style="font-weight:700;">${data.maybeHires || 0}</span></div>
        <div class="row"><span>❌ Rejected</span><span style="font-weight:700;color:#C62828">${data.noHires || 0}</span></div>
      </div>
      <div class="section">
        <div class="section-title">Insight</div>
        <p style="font-size:0.82rem;line-height:1.7;color:#444;">
          ${data.avgScore >= 4.0 ? "✅ Excellent talent pool. Average score " + data.avgScore + "/5.00 indicates high-quality sourcing." :
            data.avgScore >= 3.0 ? "⚖️ Average pool quality. Score " + data.avgScore + "/5.00. Consider raising sourcing bar." :
            "⚠️ Weak talent pool. Average " + data.avgScore + "/5.00. Pipeline needs urgent attention."}
        </p>
      </div>
    `;
  }

  return `<p style="color:#888;text-align:center;padding:2rem;">No data available for this report.</p>`;
}
