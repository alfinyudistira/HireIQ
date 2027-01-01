import { COMPETENCIES } from "../data.js";

// ─── UTILS ───────────────────────────────────────────────────────────────────
export function getDecision(scores) {
  const criticals = COMPETENCIES.filter(c => c.critical);
  const hasFailedCritical = criticals.some(c => (scores[c.id] || 0) < 3);
  const weighted = COMPETENCIES.reduce((acc, c) => acc + (scores[c.id] || 0) * c.weight, 0);
  if (hasFailedCritical) return { label: "NO HIRE — Critical Hurdle Failed", color: "#E8835A", grade: "F", score: weighted };
  if (weighted >= 4.0) return { label: "STRONG HIRE ✦ Extend Offer", color: "#74C476", grade: "A", score: weighted };
  if (weighted >= 3.5) return { label: "HIRE — Consider Offer", color: "var(--gold)", grade: "B", score: weighted };
  if (weighted >= 3.0) return { label: "MAYBE — Team Discussion", color: "#6BAED6", grade: "C", score: weighted };
  return { label: "NO HIRE", color: "#E8835A", grade: "D", score: weighted };
}
