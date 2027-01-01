import { COMPETENCIES } from "./data.js";

/* ─────────────── CONSTANTS ─────────────── */
const CRITICAL_THRESHOLD = 3;
const SCORE_MIN = 0;
const SCORE_MAX = 5;

const TONE_TOKENS = {
  danger:  { fg: "var(--err-fg)",  bg: "var(--err-bg)",  bd: "var(--err-bd)",  hex: "#E8835A" },
  success: { fg: "var(--ok-fg)",   bg: "var(--ok-bg)",   bd: "var(--ok-bd)",   hex: "#74C476" },
  gold:    { fg: "var(--gold)",    bg: "var(--gold-soft)", bd: "var(--gold-border)", hex: "#C8A97E" },
  info:    { fg: "var(--info-fg)", bg: "var(--info-bg)", bd: "var(--info-bd)", hex: "#6BAED6" },
};

const GRADE_TIERS = [
  { min: 4.0, label: "STRONG HIRE — Extend Offer", tone: "success", grade: "A" },
  { min: 3.5, label: "HIRE — Consider Offer",      tone: "gold",    grade: "B" },
  { min: 3.0, label: "MAYBE — Team Discussion",    tone: "info",    grade: "C" },
  { min: 0,   label: "NO HIRE",                    tone: "danger",  grade: "D" },
];

/* ─────────────── HELPERS ─────────────── */
function normalizeScore(val) {
  const n = Number(val);
  if (!Number.isFinite(n)) return 0;
  return Math.max(SCORE_MIN, Math.min(SCORE_MAX, n));
}

function isScored(val) {
  return val !== undefined && val !== null && val !== "" && Number.isFinite(Number(val));
}

/* ─────────────── MAIN FUNCTION ─────────────── */
/**
 * Compute hiring decision from competency scores.
 * @param {Object} scores  { [competencyId]: number }
 * @returns {Object}       decision + rich breakdown
 */
export function getDecision(scores = {}) {
  const safeScores = scores && typeof scores === "object" ? scores : {};

  /* ── Build detailed per-competency breakdown ── */
  const details = COMPETENCIES.map((c) => {
    const score = normalizeScore(safeScores[c.id]);
    const scored = isScored(safeScores[c.id]);
    const passedCritical = !c.critical || score >= CRITICAL_THRESHOLD;

    return {
      id: c.id,
      short: c.short,
      weight: c.weight,
      critical: Boolean(c.critical),
      score,
      weighted: score * c.weight,
      passedCritical,
      isScored: scored,
    };
  });

  const criticals = details.filter((d) => d.critical);
  const failedCriticals = criticals.filter((d) => !d.passedCritical);
  const hasFailedCritical = failedCriticals.length > 0;

  const weighted = details.reduce((sum, d) => sum + d.weighted, 0);
  const scoredDetails = details.filter((d) => d.isScored);
  const completeness = details.length > 0
    ? Math.round((scoredDetails.length / details.length) * 100)
    : 0;

  const breakdown = {
    scoredCount: scoredDetails.length,
    totalCount: details.length,
    criticalCount: criticals.length,
    criticalFailed: failedCriticals.length,
    completeness,
  };

  /* ── Critical hurdle override ── */
  if (hasFailedCritical) {
    const tone = TONE_TOKENS.danger;
    return {
      // Core (backward-compatible)
      label: "NO HIRE — Critical Hurdle Failed",
      color: tone.hex,
      tone: "danger",
      grade: "F",
      score: weighted,
      hasFailedCritical: true,

      // New rich fields
      toneTokens: tone,
      failedCriticals,
      details,
      breakdown,
      isIncomplete: completeness < 100,
    };
  }

  /* ── Grade tier match ── */
  const tier = GRADE_TIERS.find((t) => weighted >= t.min) || GRADE_TIERS[GRADE_TIERS.length - 1];
  const tone = TONE_TOKENS[tier.tone];

  return {
    // Core
    label: tier.label,
    color: tone.hex,
    tone: tier.tone,
    grade: tier.grade,
    score: weighted,
    hasFailedCritical: false,

    // Rich
    toneTokens: tone,
    failedCriticals: [],
    details,
    breakdown,
    isIncomplete: completeness < 100,
  };
}

/* ─────────────── RE-EXPORT HELPERS ─────────────── */
export { CRITICAL_THRESHOLD, SCORE_MIN, SCORE_MAX, TONE_TOKENS };
