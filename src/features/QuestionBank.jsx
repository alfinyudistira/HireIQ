import { useState, useEffect, useMemo, useCallback, useRef, useDeferredValue } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sparkles, Loader2, Printer, Trash2, Copy, Check,
  Search, X, BrainCircuit, AlertTriangle, RotateCcw,
  Star, Flag, Clock, ChevronDown, FileJson, Filter,
} from "lucide-react";
import { aiFetch } from "../enhance/ai.js";
import { isDefault, genericQuestions, roleName } from "../role.js";
import { COMPETENCIES } from "../data.js";

/* ─────────────── CONSTANTS ─────────────── */
const NOTES_KEY = "pulse_qb_notes";
const SCORES_KEY = "pulse_qb_scores";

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

const ROUNDS = ["all", "Round 1", "Round 2", "Round 3"];

const COMP_FILTERS = [
  { id: "all", label: "All Topics" },
  { id: "analytics", label: "Analytics" },
  { id: "email", label: "Email / CRM" },
  { id: "copy", label: "Copywriting" },
  { id: "pm", label: "Project Mgmt" },
  { id: "culture", label: "Culture & Soft" },
];

const ROUND_TONES = {
  "Round 1": { fg: "var(--gold)", bg: "var(--gold-soft)", bd: "var(--gold-border)" },
  "Round 2": { fg: "var(--ok-fg)", bg: "var(--ok-bg)", bd: "var(--ok-bd)" },
  "Round 3": { fg: "var(--info-fg)", bg: "var(--info-bg)", bd: "var(--info-bd)" },
};

const SCORE_VALUES = [1, 2, 3, 4, 5];

/* ─────────────── HELPERS ─────────────── */
function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : fallback;
  } catch {
    return fallback;
  }
}

/** Highlight matching text */
function Highlight({ text, query }) {
  if (!query) return text;
  const lower = text.toLowerCase();
  const q = query.toLowerCase();
  const idx = lower.indexOf(q);
  if (idx < 0) return text;
  return (
    <>
      {text.slice(0, idx)}
      <mark
        style={{
          background: "var(--gold-soft)",
          color: "var(--gold)",
          padding: "0 2px",
          borderRadius: 3,
        }}
      >
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function QuestionBank() {
  const reduce = useReducedMotion();
  const [activeRound, setActiveRound] = useState("all");
  const [activeComp, setActiveComp] = useState("all");
  const [query, setQuery] = useState("");
  const [notes, setNotes] = useState(() => readJSON(NOTES_KEY, {}));
  const [scores, setScores] = useState(() => readJSON(SCORES_KEY, {}));
  const [coachLoading, setCoachLoading] = useState({});
  const [coachOutput, setCoachOutput] = useState({});
  const [coachError, setCoachError] = useState({});
  const [sessionContext, setSessionContext] = useState([]);
  const [copiedId, setCopiedId] = useState(null);
  const [collapsed, setCollapsed] = useState({});
  const [onlyScored, setOnlyScored] = useState(false);

  const copyTimer = useRef(null);
  const searchRef = useRef(null);

  const deferredQuery = useDeferredValue(query.trim().toLowerCase());

  /* Persist */
  useEffect(() => {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
    } catch {}
  }, [notes]);

  useEffect(() => {
    try {
      localStorage.setItem(SCORES_KEY, JSON.stringify(scores));
    } catch {}
  }, [scores]);

  /* Cleanup */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  /* Keyboard: "/" to focus search */
  useEffect(() => {
    const onKey = (e) => {
      const t = e.target;
      if (
        t instanceof HTMLElement &&
        (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName))
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* Derived lists */
  const list = useMemo(() => (isDefault() ? QUESTIONS : genericQuestions()), []);
  const topics = useMemo(
    () =>
      isDefault()
        ? COMP_FILTERS
        : [COMP_FILTERS[0], ...COMPETENCIES.map((c) => ({ id: c.id, label: c.short }))],
    []
  );

  const filtered = useMemo(() => {
    return list.filter((q) => {
      if (activeRound !== "all" && q.round !== activeRound) return false;
      if (activeComp !== "all" && q.comp !== activeComp) return false;
      if (onlyScored && !scores[q.id]) return false;
      if (deferredQuery) {
        return (
          q.text.toLowerCase().includes(deferredQuery) ||
          (q.intent || "").toLowerCase().includes(deferredQuery)
        );
      }
      return true;
    });
  }, [list, activeRound, activeComp, deferredQuery, onlyScored, scores]);

  const notesCount = useMemo(
    () => Object.values(notes).filter((v) => v && v.trim()).length,
    [notes]
  );

  const scoredCount = useMemo(
    () => Object.values(scores).filter((v) => v > 0).length,
    [scores]
  );

  const avgScore = useMemo(() => {
    const vals = Object.values(scores).filter((v) => v > 0);
    if (!vals.length) return null;
    return (vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1);
  }, [scores]);

  /* Handlers */
  const resetFilters = useCallback(() => {
    setActiveRound("all");
    setActiveComp("all");
    setQuery("");
    setOnlyScored(false);
  }, []);

  const clearAllNotes = useCallback(() => {
    setNotes({});
    setCoachOutput({});
    setCoachError({});
    setSessionContext([]);
  }, []);

  const clearAllScores = useCallback(() => {
    setScores({});
  }, []);

  const setScore = useCallback((id, value) => {
    setScores((prev) => ({ ...prev, [id]: prev[id] === value ? 0 : value }));
  }, []);

  const toggleCollapsed = useCallback((id) => {
    setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const copyAnalysis = useCallback(async (id, text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  }, []);

  const runCoach = useCallback(
    async (q) => {
      const note = (notes[q.id] || "").trim();
      if (!note) {
        setCoachError((prev) => ({
          ...prev,
          [q.id]: "Write a candidate answer in the notes field first, then click Analyze.",
        }));
        return;
      }

      setCoachLoading((prev) => ({ ...prev, [q.id]: true }));
      setCoachOutput((prev) => ({ ...prev, [q.id]: "" }));
      setCoachError((prev) => ({ ...prev, [q.id]: "" }));

      try {
        const response = await aiFetch("/api/claude", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            model: "claude-sonnet-4-20250514",
            max_tokens: 1000,
            messages: [
              {
                role: "user",
                content: `You are a senior HR consultant evaluating the SAME candidate across multiple interview questions for a ${roleName()} role at HireIQ.

${
  sessionContext.length > 0
    ? `PREVIOUS ANSWERS FROM THIS CANDIDATE:\n${sessionContext
        .map((s) => `Q: "${s.q}"\nA: "${s.a}"`)
        .join("\n\n")}\n\n`
    : ""
}CURRENT QUESTION: "${q.text}"
Evaluation focus: ${q.intent}
Candidate's answer: "${note}"

Provide:
1. 🟢 GREEN FLAGS (max 2 bullet points)
2. 🔴 RED FLAGS (max 2 bullet points, or "None detected")
3. 💡 SUGGESTED FOLLOW-UP QUESTION
4. ⭐ SCORE SUGGESTION: X/5 with reason
${
  sessionContext.length > 0
    ? "5. 🔗 PATTERN OBSERVED: Any consistency/inconsistency vs previous answers?"
    : ""
}

Max 330 words total.`,
              },
            ],
          }),
        });

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(
            data?.error?.message || data?.error || `Request failed (${response.status})`
          );
        }
        const text = data.content?.[0]?.text;
        if (!text) {
          throw new Error("AI returned an empty response. Please try again.");
        }

        setCoachOutput((prev) => ({ ...prev, [q.id]: text }));
        setSessionContext((prev) => [
          ...prev.slice(-4),
          { q: q.text.substring(0, 60), a: note.substring(0, 100) },
        ]);
      } catch (e) {
        setCoachError((prev) => ({
          ...prev,
          [q.id]: e?.message || "Error contacting AI Coach. Please try again.",
        }));
      } finally {
        setCoachLoading((prev) => ({ ...prev, [q.id]: false }));
      }
    },
    [notes, sessionContext]
  );

  /* Export JSON summary */
  const exportJSON = useCallback(() => {
    const payload = {
      generated: new Date().toISOString(),
      role: roleName(),
      total: list.length,
      notesCount,
      scoredCount,
      avgScore: avgScore ? parseFloat(avgScore) : null,
      items: list.map((q) => ({
        id: q.id,
        round: q.round,
        comp: q.comp,
        question: q.text,
        intent: q.intent,
        note: notes[q.id] || "",
        score: scores[q.id] || 0,
        aiAnalysis: coachOutput[q.id] || "",
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-question-bank-session.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [list, notes, scores, coachOutput, notesCount, scoredCount, avgScore]);

  const iconBtn = { display: "inline-flex", alignItems: "center", gap: 7 };

  /* ─────────────── RENDER ─────────────── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 960, margin: "0 auto" }}
    >
      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: "1.5rem",
        }}
      >
        <div>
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
            Module 07 — Interview Intelligence
          </p>
          <h2
            style={{
              fontFamily: "var(--font-display)",
              fontSize: "clamp(1.7rem, 4vw, 2.5rem)",
              color: "var(--n-f0eae0)",
              fontWeight: 600,
              letterSpacing: "-0.02em",
              margin: "0 0 0.4rem",
            }}
          >
            Question Bank
          </h2>
          <p
            style={{
              color: "var(--n-999)",
              fontSize: "0.9rem",
              lineHeight: 1.6,
              maxWidth: 700,
              margin: 0,
            }}
          >
            Structured interview questions mapped by round and competency. Record
            candidate answers, score them, and analyze patterns with AI Coach.
          </p>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {notesCount > 0 && (
            <button
              type="button"
              onClick={clearAllNotes}
              style={{
                ...iconBtn,
                padding: "7px 12px",
                borderRadius: 10,
                border: "1px solid var(--border-subtle)",
                background: "var(--surface-glass)",
                color: "var(--n-ccc)",
                fontSize: "0.78rem",
                cursor: "pointer",
              }}
              title="Hapus semua catatan jawaban"
            >
              <Trash2 size={13} />
              <span>Clear Notes ({notesCount})</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick stats bar */}
      {(notesCount > 0 || scoredCount > 0) && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: 8,
            marginBottom: "1.25rem",
          }}
        >
          <div
            className="pd-card"
            style={{
              textAlign: "center",
              padding: "10px 12px",
            }}
          >
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.62rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Answered
            </div>
            <div
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "1.4rem",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {notesCount}
              <span
                style={{
                  color: "var(--n-888)",
                  fontSize: "0.72rem",
                  fontWeight: 500,
                  marginLeft: 3,
                }}
              >
                / {list.length}
              </span>
            </div>
          </div>

          <div
            className="pd-card"
            style={{
              textAlign: "center",
              padding: "10px 12px",
            }}
          >
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.62rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Scored
            </div>
            <div
              style={{
                color: "var(--ok-fg)",
                fontFamily: "var(--font-mono)",
                fontSize: "1.4rem",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {scoredCount}
            </div>
          </div>

          <div
            className="pd-card"
            style={{
              textAlign: "center",
              padding: "10px 12px",
            }}
          >
            <div
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.62rem",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Avg Score
            </div>
            <div
              style={{
                color: avgScore ? "var(--gold)" : "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "1.4rem",
                fontWeight: 700,
                fontVariantNumeric: "tabular-nums",
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
              }}
            >
              {avgScore ? (
                <>
                  <Star size={14} fill="currentColor" />
                  {avgScore}
                </>
              ) : (
                "—"
              )}
            </div>
          </div>
        </motion.div>
      )}

      {/* Filters & Search */}
      <div
        className="pd-card"
        style={{ marginBottom: "1.25rem", display: "grid", gap: "0.85rem" }}
      >
        <div
          style={{
            display: "flex",
            gap: "0.65rem",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {ROUNDS.map((r) => {
              const active = activeRound === r;
              return (
                <button
                  key={r}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveRound(r)}
                  style={{
                    background: active
                      ? "linear-gradient(125deg, var(--gold), var(--gold-bright))"
                      : "var(--surface-glass)",
                    border: `1px solid ${active ? "var(--gold)" : "var(--border-subtle)"}`,
                    color: active ? "#141210" : "var(--n-aaa)",
                    padding: "0.48rem 0.95rem",
                    borderRadius: 10,
                    cursor: "pointer",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.72rem",
                    fontWeight: active ? 700 : 500,
                    textTransform: "uppercase",
                  }}
                >
                  {r === "all" ? "All Rounds" : r}
                </button>
              );
            })}
          </div>

          <div style={{ position: "relative", flex: "1 1 200px", maxWidth: 300 }}>
            <Search
              size={14}
              style={{
                position: "absolute",
                left: 11,
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--n-888)",
                pointerEvents: "none",
              }}
            />
            <input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari pertanyaan... (tekan /)"
              aria-label="Cari pertanyaan"
              className="pd-field"
              style={{
                width: "100%",
                boxSizing: "border-box",
                paddingLeft: 32,
                paddingRight: query ? 30 : 12,
                fontSize: "0.82rem",
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                style={{
                  position: "absolute",
                  right: 6,
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "transparent",
                  border: "none",
                  color: "var(--n-888)",
                  cursor: "pointer",
                  display: "inline-flex",
                  padding: 4,
                }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>

        <div
          style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}
        >
          {topics.map((c) => {
            const active = activeComp === c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveComp(c.id)}
                style={{
                  background: active ? "var(--gold-soft)" : "transparent",
                  border: `1px solid ${active ? "var(--gold-border)" : "var(--border-subtle)"}`,
                  color: active ? "var(--gold)" : "var(--n-999)",
                  padding: "0.35rem 0.8rem",
                  borderRadius: 99,
                  cursor: "pointer",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  fontWeight: active ? 600 : 400,
                }}
              >
                {c.label}
              </button>
            );
          })}

          {/* Only scored filter */}
          <button
            type="button"
            aria-pressed={onlyScored}
            onClick={() => setOnlyScored((v) => !v)}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
              background: onlyScored ? "var(--ok-bg)" : "transparent",
              border: `1px solid ${onlyScored ? "var(--ok-bd)" : "var(--border-subtle)"}`,
              color: onlyScored ? "var(--ok-fg)" : "var(--n-999)",
              padding: "0.35rem 0.8rem",
              borderRadius: 99,
              cursor: "pointer",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              fontWeight: onlyScored ? 600 : 400,
            }}
            title="Hanya tampilkan yang sudah dinilai"
          >
            <Filter size={11} />
            <span>Scored only</span>
          </button>

          <span
            style={{
              marginLeft: "auto",
              color: "var(--n-888)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {filtered.length} / {list.length} shown
          </span>
        </div>
      </div>

      {/* Session Memory Banner */}
      <AnimatePresence>
        {sessionContext.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="pd-card"
            style={{
              background: "var(--info-bg)",
              borderColor: "var(--info-bd)",
              marginBottom: "1.25rem",
              padding: "0.9rem 1.15rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <div
                style={{
                  ...iconBtn,
                  color: "var(--info-fg)",
                  fontSize: "0.82rem",
                }}
              >
                <BrainCircuit size={16} />
                <span>
                  <strong>Session Memory aktif:</strong> {sessionContext.length}{" "}
                  jawaban tersimpan untuk analisis pola kandidat ini.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSessionContext([])}
                style={{
                  ...iconBtn,
                  background: "transparent",
                  border: "1px solid var(--info-bd)",
                  color: "var(--info-fg)",
                  padding: "4px 10px",
                  borderRadius: 8,
                  fontSize: "0.72rem",
                  cursor: "pointer",
                  fontFamily: "var(--font-mono)",
                }}
              >
                <X size={12} /> Clear
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Question Cards */}
      {filtered.length === 0 ? (
        <div
          className="pd-card pd-empty"
          style={{ textAlign: "center", padding: "2.5rem 1.5rem" }}
        >
          <p
            style={{
              color: "var(--n-999)",
              margin: "0 0 1rem",
              fontSize: "0.9rem",
            }}
          >
            Tidak ada pertanyaan yang cocok dengan filter saat ini.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            style={{
              ...iconBtn,
              padding: "0.55rem 1rem",
              borderRadius: 10,
              border: "1px solid var(--gold-border)",
              background: "var(--gold-soft)",
              color: "var(--gold)",
              fontSize: "0.78rem",
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCcw size={13} />
            <span>Reset Filter</span>
          </button>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          {filtered.map((q) => {
            const roundTone = ROUND_TONES[q.round] || ROUND_TONES["Round 1"];
            const loading = Boolean(coachLoading[q.id]);
            const output = coachOutput[q.id];
            const err = coachError[q.id];
            const isCollapsed = Boolean(collapsed[q.id]);
            const score = scores[q.id] || 0;
            const hasNote = Boolean((notes[q.id] || "").trim());

            return (
              <motion.div
                key={q.id}
                layout={!reduce}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="pd-card"
              >
                {/* Header row: round, id, score badge, collapse button */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "0.5rem",
                    marginBottom: isCollapsed ? 0 : "0.85rem",
                    flexWrap: "wrap",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      gap: "0.5rem",
                      alignItems: "center",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        background: roundTone.bg,
                        color: roundTone.fg,
                        border: `1px solid ${roundTone.bd}`,
                        padding: "0.2rem 0.6rem",
                        borderRadius: 6,
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.66rem",
                        fontWeight: 700,
                      }}
                    >
                      {q.round}
                    </span>
                    <span
                      style={{
                        color: "var(--n-888)",
                        fontFamily: "var(--font-mono)",
                        fontSize: "0.68rem",
                      }}
                    >
                      Q{q.id}
                    </span>
                    {hasNote && (
                      <span
                        className="pd-badge"
                        data-dot="false"
                        data-tone="info"
                        style={{ fontSize: "0.58rem", padding: "2px 6px" }}
                      >
                        <Check size={10} /> Answered
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => toggleCollapsed(q.id)}
                    aria-label={isCollapsed ? "Expand question" : "Collapse question"}
                    aria-expanded={!isCollapsed}
                    style={{
                      background: "transparent",
                      border: "none",
                      color: "var(--n-888)",
                      cursor: "pointer",
                      padding: 4,
                      display: "inline-flex",
                    }}
                  >
                    <ChevronDown
                      size={15}
                      style={{
                        transform: isCollapsed ? "rotate(-90deg)" : "rotate(0deg)",
                        transition: "transform 0.2s ease",
                      }}
                    />
                  </button>
                </div>

                {isCollapsed ? (
                  /* Collapsed: show one-line preview */
                  <p
                    style={{
                      color: "var(--n-888)",
                      fontSize: "0.82rem",
                      margin: 0,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {q.text}
                  </p>
                ) : (
                  <>
                    <p
                      style={{
                        color: "var(--n-f0eae0)",
                        fontSize: "0.96rem",
                        lineHeight: 1.6,
                        margin: "0 0 0.85rem",
                        fontWeight: 500,
                      }}
                    >
                      <Highlight text={q.text} query={deferredQuery} />
                    </p>

                    <div
                      style={{
                        background: "var(--surface-glass)",
                        borderLeft: "2px solid var(--gold-border)",
                        borderRadius: "0 8px 8px 0",
                        padding: "0.55rem 0.85rem",
                        marginBottom: "0.9rem",
                        fontSize: "0.8rem",
                        color: "var(--n-999)",
                      }}
                    >
                      <strong
                        style={{
                          color: "var(--gold)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.66rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        Evaluation Lens:{" "}
                      </strong>
                      <Highlight text={q.intent} query={deferredQuery} />
                    </div>

                    <textarea
                      value={notes[q.id] || ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNotes((n) => ({ ...n, [q.id]: val }));
                        if (err) setCoachError((prev) => ({ ...prev, [q.id]: "" }));
                      }}
                      placeholder="Paste or type candidate's answer here, then click Analyze Answer..."
                      className="pd-field"
                      style={{
                        width: "100%",
                        boxSizing: "border-box",
                        resize: "vertical",
                        minHeight: 84,
                        fontFamily: "var(--font-sans)",
                        fontSize: "0.84rem",
                        lineHeight: 1.55,
                      }}
                    />

                    {/* Score selector */}
                    <div
                      style={{
                        marginTop: "0.75rem",
                        display: "flex",
                        alignItems: "center",
                        gap: 10,
                        flexWrap: "wrap",
                      }}
                    >
                      <span
                        style={{
                          color: "var(--n-888)",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.68rem",
                          textTransform: "uppercase",
                          letterSpacing: "0.06em",
                        }}
                      >
                        Score:
                      </span>
                      <div style={{ display: "flex", gap: 4 }}>
                        {SCORE_VALUES.map((v) => {
                          const isActive = score === v;
                          return (
                            <button
                              key={v}
                              type="button"
                              aria-label={`Score ${v} of 5`}
                              aria-pressed={isActive}
                              onClick={() => setScore(q.id, v)}
                              title={`${v}/5`}
                              style={{
                                width: 32,
                                height: 32,
                                borderRadius: 8,
                                border: `1px solid ${isActive ? "var(--gold)" : "var(--border-subtle)"}`,
                                background: isActive
                                  ? "var(--gold-soft)"
                                  : "var(--surface-glass)",
                                color: isActive ? "var(--gold)" : "var(--n-999)",
                                cursor: "pointer",
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 700,
                                fontSize: "0.78rem",
                                fontFamily: "var(--font-mono)",
                                transition: "all 0.15s ease",
                              }}
                            >
                              {v}
                            </button>
                          );
                        })}
                      </div>
                      {score > 0 && (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            color: "var(--gold)",
                            fontFamily: "var(--font-mono)",
                            fontSize: "0.75rem",
                            fontWeight: 700,
                          }}
                        >
                          <Star size={12} fill="currentColor" /> {score}/5
                        </span>
                      )}
                    </div>

                    {/* AI Coach Button */}
                    <div style={{ marginTop: "0.85rem" }}>
                      <button
                        type="button"
                        onClick={() => runCoach(q)}
                        disabled={loading}
                        style={{
                          ...iconBtn,
                          background: loading
                            ? "var(--surface-glass)"
                            : "var(--info-bg)",
                          border: `1px solid ${loading ? "var(--border-subtle)" : "var(--info-bd)"}`,
                          color: loading ? "var(--n-888)" : "var(--info-fg)",
                          padding: "0.58rem 1rem",
                          borderRadius: 10,
                          cursor: loading ? "not-allowed" : "pointer",
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.72rem",
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: "0.04em",
                        }}
                      >
                        {loading ? (
                          <>
                            <Loader2 size={14} className="pd-spinner" />
                            <span>Analyzing...</span>
                          </>
                        ) : (
                          <>
                            <Sparkles size={14} />
                            <span>Analyze Answer with AI</span>
                          </>
                        )}
                      </button>

                      {err && (
                        <div
                          style={{
                            marginTop: "0.75rem",
                            background: "var(--err-bg)",
                            border: "1px solid var(--err-bd)",
                            borderRadius: 10,
                            padding: "0.7rem 0.95rem",
                            color: "var(--err-fg)",
                            fontSize: "0.8rem",
                            display: "flex",
                            gap: 8,
                            alignItems: "center",
                          }}
                        >
                          <AlertTriangle size={14} style={{ flexShrink: 0 }} />
                          <span>{err}</span>
                        </div>
                      )}

                      {output && (
                        <motion.div
                          initial={{ opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          style={{
                            marginTop: "0.75rem",
                            background: "var(--info-bg)",
                            border: "1px solid var(--info-bd)",
                            borderRadius: 10,
                            padding: "1rem 1.15rem",
                          }}
                        >
                          <div
                            style={{
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              marginBottom: "0.65rem",
                            }}
                          >
                            <span
                              style={{
                                ...iconBtn,
                                color: "var(--info-fg)",
                                fontFamily: "var(--font-mono)",
                                fontSize: "0.68rem",
                                textTransform: "uppercase",
                                letterSpacing: "0.08em",
                                fontWeight: 700,
                              }}
                            >
                              <Sparkles size={12} />
                              AI Coach Analysis
                            </span>
                            <button
                              type="button"
                              onClick={() => copyAnalysis(q.id, output)}
                              style={{
                                ...iconBtn,
                                background: "transparent",
                                border: "1px solid var(--info-bd)",
                                color:
                                  copiedId === q.id
                                    ? "var(--ok-fg)"
                                    : "var(--info-fg)",
                                padding: "3px 8px",
                                borderRadius: 6,
                                fontSize: "0.68rem",
                                cursor: "pointer",
                              }}
                            >
                              {copiedId === q.id ? (
                                <Check size={11} />
                              ) : (
                                <Copy size={11} />
                              )}
                              <span>
                                {copiedId === q.id ? "Tersalin" : "Salin"}
                              </span>
                            </button>
                          </div>
                          <pre
                            style={{
                              color: "var(--n-f0eae0)",
                              fontSize: "0.82rem",
                              lineHeight: 1.65,
                              whiteSpace: "pre-wrap",
                              fontFamily: "var(--font-sans)",
                              margin: 0,
                            }}
                          >
                            {output}
                          </pre>
                        </motion.div>
                      )}
                    </div>
                  </>
                )}
              </motion.div>
            );
          })}
        </div>
      )}

      {/* Export Actions */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 8,
          marginTop: "1.5rem",
        }}
      >
        <button
          type="button"
          onClick={() => window.print()}
          style={{
            ...iconBtn,
            justifyContent: "center",
            background: "linear-gradient(125deg, var(--gold), var(--gold-bright))",
            border: "none",
            color: "#141210",
            padding: "0.9rem",
            borderRadius: 12,
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
            fontSize: "0.86rem",
            fontWeight: 700,
          }}
        >
          <Printer size={16} />
          <span>Print / PDF</span>
        </button>

        <button
          type="button"
          onClick={exportJSON}
          style={{
            ...iconBtn,
            justifyContent: "center",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            color: "var(--n-ccc)",
            padding: "0.9rem",
            borderRadius: 12,
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
            fontSize: "0.86rem",
            fontWeight: 600,
          }}
        >
          <FileJson size={16} />
          <span>Export JSON</span>
        </button>
      </div>
    </motion.div>
  );
}
