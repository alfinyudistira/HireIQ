import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Check, AlertTriangle, Scale, TrendingUp, CheckCircle2,
  Printer, Copy, RotateCcw, ShieldAlert, User, Wrench,
  FileJson, Calendar, Flag, CheckCheck,
} from "lucide-react";
import { isDefault, genericTasks } from "../role.js";

/* ─────────────── CONSTANTS ─────────────── */
const STORAGE_KEY = "pulse_onboarding";

const TONE_STYLES = {
  danger: { fg: "var(--err-fg)", bg: "var(--err-bg)", bd: "var(--err-bd)" },
  warn: { fg: "var(--warn-fg)", bg: "var(--warn-bg)", bd: "var(--warn-bd)" },
  info: { fg: "var(--info-fg)", bg: "var(--info-bg)", bd: "var(--info-bd)" },
  success: { fg: "var(--ok-fg)", bg: "var(--ok-bg)", bd: "var(--ok-bd)" },
  gold: { fg: "var(--gold)", bg: "var(--gold-soft)", bd: "var(--gold-border)" },
};

const MARKETING_TASKS = [
  { id: "w1_1", phase: "Week 1 (Days 1–5)", task: "IT Setup: Laptop, accounts, tool access", owner: "IT Team", deliverable: "GA4, Meta, LinkedIn ready" },
  { id: "w1_2", phase: "Week 1 (Days 1–5)", task: "Meet manager for 1-on-1 kickoff", owner: "Manager", deliverable: "Clear 90-day objectives" },
  { id: "w1_3", phase: "Week 1 (Days 1–5)", task: "Meet onboarding buddy", owner: "HR", deliverable: "Schedule weekly check-ins" },
  { id: "w1_4", phase: "Week 1 (Days 1–5)", task: "Shadow customer service (2 hours)", owner: "CS Manager", deliverable: "3+ key insights documented" },
  { id: "w1_5", phase: "Week 1 (Days 1–5)", task: "Audit current social media channels", owner: "Self", deliverable: "3+ improvement recommendations" },
  { id: "d30_1", phase: "Days 6–30 (Learning)", task: "Take over daily social media & drafts", owner: "Self", deliverable: "Consistent posting, manager approval" },
  { id: "d30_2", phase: "Days 6–30 (Learning)", task: "Setup tracking for new project", owner: "Self", deliverable: "Pixels & GA4 goals firing correctly" },
  { id: "d30_3", phase: "Days 6–30 (Learning)", task: "Month 1 / 30-Day performance review", owner: "Manager", deliverable: "Feedback session & alignment" },
  { id: "d30_4", phase: "Days 6–30 (Learning)", task: "Complete platform certifications", owner: "Self", deliverable: "Google Ads / Meta certs uploaded" },
  { id: "d30_5", phase: "Days 6–30 (Learning)", task: "Review competitor ad strategies", owner: "Self", deliverable: "Competitor matrix document" },
  { id: "d60_1", phase: "Days 31–60 (Execution)", task: "Launch & monitor independent campaign", owner: "Self", deliverable: "Campaign live, tracked daily" },
  { id: "d60_2", phase: "Days 31–60 (Execution)", task: "A/B test email subject lines", owner: "Self", deliverable: "Implement winning variant" },
  { id: "d60_3", phase: "Days 31–60 (Execution)", task: "Optimize underperforming ad campaign", owner: "Self", deliverable: "CPA reduced 10%+" },
  { id: "d60_4", phase: "Days 31–60 (Execution)", task: "60-day competency assessment", owner: "Manager", deliverable: "Progress on 2–3 development areas" },
  { id: "d60_5", phase: "Days 31–60 (Execution)", task: "Present monthly results to team", owner: "Self", deliverable: "Clear action items identified" },
  { id: "d90_1", phase: "Days 61–90 (Impact)", task: "Lead major campaign end-to-end", owner: "Self", deliverable: "ROI positive, learnings documented" },
  { id: "d90_2", phase: "Days 61–90 (Impact)", task: "Identify & implement process improvement", owner: "Self", deliverable: "Team efficiency +10%" },
  { id: "d90_3", phase: "Days 61–90 (Impact)", task: "Participate in budget planning", owner: "Manager", deliverable: "Data-driven allocation" },
  { id: "d90_4", phase: "Days 61–90 (Impact)", task: "90-day comprehensive review", owner: "Manager", deliverable: "Performance score 4.0+/5.0" },
  { id: "d90_5", phase: "Days 61–90 (Impact)", task: "Mentor new team member", owner: "Self", deliverable: "Onboarding support provided" },
];

const BLOCKER_OPTIONS = [
  { value: "", label: "No current bottlenecks (On Track)" },
  { value: "it", label: "IT & System Access Delays" },
  { value: "skill", label: "Skill Gap: Technical Execution" },
  { value: "manager", label: "Lack of Manager Direction / Unavailable" },
  { value: "culture", label: "Culture & Team Integration Struggles" },
];

/* ─────────────── HELPERS ─────────────── */
function readSaved() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { hireName: "", checked: {}, blocker: "", startDate: "" };
    const parsed = JSON.parse(raw);
    return {
      hireName: typeof parsed.hireName === "string" ? parsed.hireName : "",
      checked: parsed.checked && typeof parsed.checked === "object" ? parsed.checked : {},
      blocker: typeof parsed.blocker === "string" ? parsed.blocker : "",
      startDate: typeof parsed.startDate === "string" ? parsed.startDate : "",
    };
  } catch {
    return { hireName: "", checked: {}, blocker: "", startDate: "" };
  }
}

function getOwnerTone(owner = "") {
  const lower = owner.toLowerCase();
  if (lower.includes("self")) return TONE_STYLES.success;
  if (lower.includes("it")) return TONE_STYLES.info;
  if (lower.includes("hr")) return TONE_STYLES.warn;
  return TONE_STYLES.gold;
}

function parseLocalDate(isoDate) {
  if (!isoDate) return null;
  const d = new Date(`${isoDate}T00:00:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function formatDateID(date) {
  return date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

/* ─────────────── ANIMATED COUNTER ─────────────── */
function AnimatedNumber({ value, suffix = "%", duration = 450 }) {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const rafRef = useRef(null);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduce || prevRef.current === value) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }
    const from = prevRef.current;
    const to = value;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(from + (to - from) * eased));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
      else prevRef.current = to;
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [value, duration, reduce]);

  return (
    <span
      style={{
        fontFamily: "var(--font-mono)",
        fontSize: "0.9rem",
        fontWeight: 700,
        fontVariantNumeric: "tabular-nums",
      }}
    >
      {display}
      {suffix}
    </span>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function Onboarding() {
  const reduce = useReducedMotion();
  const initial = useMemo(readSaved, []);
  const [hireName, setHireName] = useState(initial.hireName);
  const [checked, setChecked] = useState(initial.checked);
  const [blocker, setBlocker] = useState(initial.blocker);
  const [startDate, setStartDate] = useState(initial.startDate);
  const [copied, setCopied] = useState(false);
  const [milestone, setMilestone] = useState(null);
  const copyTimer = useRef(null);
  const milestoneTimer = useRef(null);
  const prevPercentRef = useRef(0);
  const isFirstRef = useRef(true);

  /* Persist */
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ hireName, checked, blocker, startDate })
      );
    } catch {}
  }, [hireName, checked, blocker, startDate]);

  /* Cleanup */
  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
      if (milestoneTimer.current) clearTimeout(milestoneTimer.current);
    },
    []
  );

  /* Derived */
  const tasks = useMemo(() => (isDefault() ? MARKETING_TASKS : genericTasks()), []);
  const phases = useMemo(() => [...new Set(tasks.map((t) => t.phase))], [tasks]);

  const totalTasks = tasks.length;
  const completedTasks = useMemo(
    () => tasks.filter((t) => Boolean(checked[t.id])).length,
    [tasks, checked]
  );
  const progressPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  /* Milestone tracking (skip initial load) */
  useEffect(() => {
    if (isFirstRef.current) {
      isFirstRef.current = false;
      prevPercentRef.current = progressPercent;
      return;
    }
    const milestones = [25, 50, 75, 100];
    const prev = prevPercentRef.current;
    const crossed = milestones.find((m) => prev < m && progressPercent >= m);
    if (crossed && !reduce) {
      setMilestone(crossed);
      if (milestoneTimer.current) clearTimeout(milestoneTimer.current);
      milestoneTimer.current = setTimeout(() => setMilestone(null), 2800);
    }
    prevPercentRef.current = progressPercent;
  }, [progressPercent, reduce]);

  /* Estimated end date */
  const endDate = useMemo(() => {
    const d = parseLocalDate(startDate);
    if (!d) return null;
    d.setDate(d.getDate() + 90);
    return d;
  }, [startDate]);

  /* Days remaining */
  const daysRemaining = useMemo(() => {
    if (!endDate) return null;
    return Math.ceil((endDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  }, [endDate]);

  const risk = useMemo(() => {
    const name = hireName.trim() || "New Hire";
    if (progressPercent < 25) {
      return {
        label: "HIGH FLIGHT RISK",
        desc: `${name} is in the critical setup phase. Vulnerable to early turnover if neglected.`,
        tone: TONE_STYLES.danger,
        icon: AlertTriangle,
      };
    }
    if (progressPercent < 60) {
      return {
        label: "RAMPING UP",
        desc: `${name} is gaining momentum, but still needs consistent manager check-ins.`,
        tone: TONE_STYLES.warn,
        icon: Scale,
      };
    }
    if (progressPercent < 90) {
      return {
        label: "PRODUCTIVE",
        desc: `${name} is executing independently and approaching positive ROI for the team.`,
        tone: TONE_STYLES.info,
        icon: TrendingUp,
      };
    }
    return {
      label: "FULLY AUTONOMOUS",
      desc: `${name} is fully integrated and running work independently with minimal oversight.`,
      tone: TONE_STYLES.success,
      icon: CheckCircle2,
    };
  }, [progressPercent, hireName]);

  const RiskIcon = risk.icon;

  /* Handlers */
  const toggleCheck = useCallback((id) => {
    setChecked((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const togglePhase = useCallback(
    (phase) => {
      setChecked((prev) => {
        const phaseTasks = tasks.filter((t) => t.phase === phase);
        const allDone = phaseTasks.every((t) => prev[t.id]);
        const next = { ...prev };
        phaseTasks.forEach((t) => {
          next[t.id] = !allDone;
        });
        return next;
      });
    },
    [tasks]
  );

  const resetAll = useCallback(() => {
    setHireName("");
    setChecked({});
    setBlocker("");
    setStartDate("");
  }, []);

  const blockerAdvice = useMemo(() => {
    const name = hireName.trim() || "the employee";
    if (blocker === "it")
      return `Escalate to IT Helpdesk via priority channel. Provide offline reading materials (Brand Book, Strategy PDFs) so ${name} isn't sitting idle, and assign a temporary buddy for shadowing.`;
    if (blocker === "skill")
      return `Adjust 30-day goals to prioritize learning over output. Pair ${name} with a senior team member for a 2-hour technical walkthrough and assign targeted online certifications.`;
    if (blocker === "manager")
      return `Manager misalignment is the top reason new hires resign. Enforce daily 15-minute morning standups between ${name} and the manager to unblock immediate tasks and clarify direction.`;
    if (blocker === "culture")
      return `Schedule a casual 1-on-1 coffee chat with an empathetic peer (not the manager). Revisit core values and reinforce psychological safety for asking early questions.`;
    return "";
  }, [blocker, hireName]);

  const buildPlanText = useCallback(() => {
    const name = hireName.trim() || "New Hire";
    const parsedStart = parseLocalDate(startDate);
    const lines = [
      "HireIQ — 90-Day Onboarding Plan",
      `Employee: ${name}`,
      parsedStart ? `Start date: ${formatDateID(parsedStart)}` : null,
      endDate ? `Target end date: ${formatDateID(endDate)}` : null,
      `Progress: ${completedTasks}/${totalTasks} (${progressPercent}%) — ${risk.label}`,
      "",
    ].filter(Boolean);

    phases.forEach((phase) => {
      lines.push(`── ${phase} ──`);
      tasks
        .filter((t) => t.phase === phase)
        .forEach((t) => {
          lines.push(
            `[${checked[t.id] ? "x" : " "}] ${t.task} (${t.owner}) → ${t.deliverable}`
          );
        });
      lines.push("");
    });

    if (blocker && blockerAdvice) {
      lines.push("── Active Bottleneck Intervention ──");
      lines.push(blockerAdvice);
    }
    return lines.join("\n");
  }, [hireName, startDate, endDate, completedTasks, totalTasks, progressPercent, risk.label, phases, tasks, checked, blocker, blockerAdvice]);

  const copyPlan = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(buildPlanText());
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  }, [buildPlanText]);

  const exportJSON = useCallback(() => {
    const payload = {
      generated: new Date().toISOString(),
      employee: hireName.trim() || "New Hire",
      startDate: startDate || null,
      endDate: endDate ? endDate.toISOString() : null,
      progress: {
        completed: completedTasks,
        total: totalTasks,
        percent: progressPercent,
        status: risk.label,
      },
      phases: phases.map((phase) => ({
        phase,
        tasks: tasks
          .filter((t) => t.phase === phase)
          .map((t) => ({
            task: t.task,
            owner: t.owner,
            deliverable: t.deliverable,
            done: Boolean(checked[t.id]),
          })),
      })),
      blocker: blocker ? { id: blocker, advice: blockerAdvice } : null,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "hireiq-onboarding-plan.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [hireName, startDate, endDate, completedTasks, totalTasks, progressPercent, risk.label, phases, tasks, checked, blocker, blockerAdvice]);

  const iconBtn = { display: "inline-flex", alignItems: "center", gap: 7 };

  /* ─────────────── RENDER ─────────────── */
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
      style={{ maxWidth: 1120, margin: "0 auto", position: "relative" }}
    >
      {/* Milestone Toast */}
      <AnimatePresence>
        {milestone && (
          <motion.div
            initial={{ opacity: 0, y: -20, x: "-50%", scale: 0.92 }}
            animate={{ opacity: 1, y: 0, x: "-50%", scale: 1 }}
            exit={{ opacity: 0, y: -20, x: "-50%", scale: 0.92 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            style={{
              position: "fixed",
              top: 80,
              left: "50%",
              zIndex: 60,
              display: "inline-flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 20px",
              borderRadius: 14,
              background: "var(--surface-glass-strong)",
              backdropFilter: "blur(18px)",
              WebkitBackdropFilter: "blur(18px)",
              border: `1px solid ${milestone === 100 ? "var(--ok-bd)" : "var(--gold-border)"}`,
              color: milestone === 100 ? "var(--ok-fg)" : "var(--gold)",
              fontFamily: "var(--font-sans)",
              fontSize: "0.88rem",
              fontWeight: 600,
              boxShadow: "0 14px 40px rgba(0,0,0,0.4)",
              whiteSpace: "nowrap",
            }}
          >
            {milestone === 100 ? (
              <CheckCircle2 size={18} />
            ) : (
              <Flag size={18} />
            )}
            <span>
              {milestone === 100
                ? "Onboarding complete!"
                : `${milestone}% milestone reached!`}
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 12,
          marginBottom: "1.75rem",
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
            Module 06 — Ramp-Up &amp; Retention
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
            Interactive 90-Day Onboarding Engine
          </h2>
          <p
            style={{
              color: "var(--n-999)",
              lineHeight: 1.6,
              fontSize: "0.9rem",
              maxWidth: 760,
              margin: 0,
            }}
          >
            Structured onboarding reduces early turnover by up to 82%. Track clear
            30-60-90 day deliverables, monitor flight risk, and trigger manager
            action plans when bottlenecks appear.
          </p>
        </div>

        <button
          type="button"
          onClick={resetAll}
          style={{
            ...iconBtn,
            padding: "7px 12px",
            borderRadius: 10,
            border: "1px solid var(--border-subtle)",
            background: "var(--surface-glass)",
            color: "var(--n-ccc)",
            fontSize: "0.78rem",
            fontWeight: 500,
            cursor: "pointer",
          }}
          title="Reset nama, checklist, blocker, dan tanggal"
        >
          <RotateCcw size={13} />
          <span>Reset</span>
        </button>
      </div>

      {/* Top Dashboard */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {/* Name + Start Date */}
        <div
          className="pd-card"
          style={{ display: "flex", flexDirection: "column", gap: 10, justifyContent: "center" }}
        >
          <div>
            <label
              htmlFor="hireiq-onboarding-name"
              style={{
                ...iconBtn,
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: "0.45rem",
                display: "flex",
              }}
            >
              <User size={13} />
              <span>New Hire Name</span>
            </label>
            <input
              id="hireiq-onboarding-name"
              value={hireName}
              onChange={(e) => setHireName(e.target.value)}
              placeholder="e.g. Budi Santoso"
              className="pd-field"
              style={{
                color: "var(--gold)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.95rem",
                fontWeight: 600,
                width: "100%",
                boxSizing: "border-box",
              }}
            />
          </div>
          <div>
            <label
              htmlFor="hireiq-onboarding-start"
              style={{
                ...iconBtn,
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                marginBottom: "0.45rem",
                display: "flex",
              }}
            >
              <Calendar size={13} />
              <span>Start Date (opsional)</span>
            </label>
            <input
              id="hireiq-onboarding-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="pd-field"
              style={{
                width: "100%",
                boxSizing: "border-box",
                fontFamily: "var(--font-mono)",
                fontSize: "0.82rem",
              }}
            />
            {endDate && (
              <div
                style={{
                  color: "var(--n-999)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.68rem",
                  marginTop: 4,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <span>Target end: {formatDateID(endDate)}</span>
                {daysRemaining !== null && (
                  <span
                    style={{
                      color:
                        daysRemaining < 0
                          ? "var(--err-fg)"
                          : daysRemaining < 14
                            ? "var(--warn-fg)"
                            : "var(--n-999)",
                      fontWeight: 600,
                    }}
                  >
                    {daysRemaining < 0
                      ? `${Math.abs(daysRemaining)}d overdue`
                      : `${daysRemaining}d left`}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Progress */}
        <div
          className="pd-card"
          style={{ display: "flex", flexDirection: "column", justifyContent: "center" }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "0.6rem",
            }}
          >
            <span
              style={{
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                fontSize: "0.68rem",
                textTransform: "uppercase",
                letterSpacing: "0.08em",
              }}
            >
              Time-to-Productivity
            </span>
            <span style={{ color: risk.tone.fg }}>
              <AnimatedNumber value={progressPercent} />
            </span>
          </div>
          <div
            style={{
              width: "100%",
              height: 8,
              background: "var(--surface-glass)",
              borderRadius: 99,
              overflow: "hidden",
              border: "1px solid var(--border-subtle)",
              marginBottom: "0.5rem",
            }}
          >
            <div
              style={{
                width: `${progressPercent}%`,
                height: "100%",
                background: risk.tone.fg,
                transition:
                  "width 0.45s cubic-bezier(0.22, 1, 0.36, 1), background 0.3s",
                borderRadius: 99,
              }}
            />
          </div>
          <div
            style={{
              color: "var(--n-888)",
              fontFamily: "var(--font-mono)",
              fontSize: "0.68rem",
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {completedTasks} of {totalTasks} deliverables met
          </div>
        </div>

        {/* Risk Status */}
        <div
          className="pd-card"
          style={{
            background: risk.tone.bg,
            borderColor: risk.tone.bd,
            transition: "all 0.35s ease",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
          }}
        >
          <div
            style={{
              ...iconBtn,
              color: risk.tone.fg,
              fontFamily: "var(--font-mono)",
              fontSize: "0.74rem",
              letterSpacing: "0.08em",
              fontWeight: 700,
              marginBottom: "0.4rem",
            }}
          >
            <RiskIcon size={15} />
            <span>{risk.label}</span>
          </div>
          <div style={{ color: "var(--n-ccc)", fontSize: "0.84rem", lineHeight: 1.55 }}>
            {risk.desc}
          </div>
        </div>
      </div>

      {/* Checklist Columns */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(245px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {phases.map((phase) => {
          const phaseTasks = tasks.filter((t) => t.phase === phase);
          const phaseDone = phaseTasks.filter((t) => checked[t.id]).length;
          const allDone = phaseDone === phaseTasks.length && phaseTasks.length > 0;

          return (
            <div
              key={phase}
              className="pd-card"
              style={{
                padding: 0,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <button
                type="button"
                onClick={() => togglePhase(phase)}
                aria-label={
                  allDone
                    ? `Uncheck all tasks in ${phase}`
                    : `Check all tasks in ${phase}`
                }
                title={allDone ? "Uncheck all" : "Check all"}
                style={{
                  background: "var(--surface-glass)",
                  padding: "0.85rem 1rem",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8,
                  cursor: "pointer",
                  width: "100%",
                  border: 0,
                  borderBottom: "1px solid var(--border-subtle)",
                  textAlign: "left",
                }}
              >
                <span
                  style={{
                    color: "var(--gold)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.7rem",
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  {phase}
                </span>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    color: allDone ? "var(--ok-fg)" : "var(--n-888)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.66rem",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  {phaseDone}/{phaseTasks.length}
                  {allDone && <CheckCheck size={13} />}
                </span>
              </button>

              <div style={{ padding: "0.85rem", flex: 1, display: "grid", gap: "0.6rem" }}>
                {phaseTasks.map((t) => {
                  const isDone = Boolean(checked[t.id]);
                  const ownerTone = getOwnerTone(t.owner);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      role="checkbox"
                      aria-checked={isDone}
                      onClick={() => toggleCheck(t.id)}
                      style={{
                        display: "flex",
                        gap: "0.65rem",
                        alignItems: "flex-start",
                        textAlign: "left",
                        width: "100%",
                        background: "transparent",
                        border: "none",
                        padding: "0.35rem",
                        borderRadius: 8,
                        cursor: "pointer",
                        opacity: isDone ? 0.55 : 1,
                        transition: "opacity 0.2s ease",
                      }}
                    >
                      <span
                        aria-hidden="true"
                        style={{
                          width: 17,
                          height: 17,
                          marginTop: 2,
                          borderRadius: 5,
                          flexShrink: 0,
                          border: `1.5px solid ${isDone ? risk.tone.fg : "var(--border-subtle)"}`,
                          background: isDone ? risk.tone.fg : "transparent",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#141210",
                          transition: "all 0.2s ease",
                        }}
                      >
                        {isDone && <Check size={11} strokeWidth={3} />}
                      </span>
                      <span style={{ display: "block", minWidth: 0 }}>
                        <span
                          style={{
                            display: "block",
                            color: isDone ? "var(--n-888)" : "var(--n-f0eae0)",
                            fontSize: "0.82rem",
                            fontWeight: 500,
                            marginBottom: "0.3rem",
                            textDecoration: isDone ? "line-through" : "none",
                            lineHeight: 1.35,
                          }}
                        >
                          {t.task}
                        </span>
                        <span
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.4rem",
                            flexWrap: "wrap",
                          }}
                        >
                          <span
                            style={{
                              background: ownerTone.bg,
                              color: ownerTone.fg,
                              border: `1px solid ${ownerTone.bd}`,
                              padding: "0.1rem 0.4rem",
                              borderRadius: 6,
                              fontFamily: "var(--font-mono)",
                              fontSize: "0.6rem",
                              fontWeight: 600,
                              textTransform: "uppercase",
                            }}
                          >
                            {t.owner}
                          </span>
                          <span style={{ color: "var(--n-888)", fontSize: "0.68rem" }}>
                            → {t.deliverable}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* Obstacle Intervention */}
      <div className="pd-card" style={{ marginBottom: "1.25rem" }}>
        <div
          style={{
            ...iconBtn,
            color: "var(--warn-fg)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.7rem",
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            marginBottom: "0.85rem",
            paddingBottom: "0.5rem",
            borderBottom: "1px solid var(--border-subtle)",
            fontWeight: 600,
          }}
        >
          <ShieldAlert size={14} />
          <span>Bottleneck &amp; Obstacle Intervention</span>
        </div>
        <p style={{ color: "var(--n-999)", fontSize: "0.86rem", margin: "0 0 0.85rem" }}>
          Is {hireName.trim() || "the new hire"} stuck on a task? Select a bottleneck
          to generate a Manager Action Plan.
        </p>

        <select
          value={blocker}
          onChange={(e) => setBlocker(e.target.value)}
          aria-label="Select onboarding bottleneck"
          className="pd-field"
          style={{
            width: "100%",
            maxWidth: 480,
            marginBottom: blocker ? "1rem" : 0,
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
            fontSize: "0.86rem",
          }}
        >
          {BLOCKER_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        <AnimatePresence>
          {blocker && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              style={{
                background: "var(--warn-bg)",
                border: "1px solid var(--warn-bd)",
                borderLeft: "3px solid var(--warn-fg)",
                borderRadius: 10,
                padding: "0.95rem 1.1rem",
                color: "var(--n-f0eae0)",
                fontSize: "0.86rem",
                lineHeight: 1.6,
                display: "flex",
                gap: 10,
                alignItems: "flex-start",
              }}
            >
              <Wrench
                size={16}
                style={{ color: "var(--warn-fg)", marginTop: 3, flexShrink: 0 }}
              />
              <span>
                <strong style={{ color: "var(--warn-fg)" }}>Action Plan:</strong>{" "}
                {blockerAdvice}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Export Actions */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 8,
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
          <span>Print / PDF Plan</span>
        </button>

        <button
          type="button"
          onClick={copyPlan}
          style={{
            ...iconBtn,
            justifyContent: "center",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
            padding: "0.9rem",
            borderRadius: 12,
            cursor: "pointer",
            fontFamily: "var(--font-sans)",
            fontSize: "0.86rem",
            fontWeight: 600,
          }}
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
          <span>{copied ? "Tersalin" : "Salin Checklist"}</span>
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
