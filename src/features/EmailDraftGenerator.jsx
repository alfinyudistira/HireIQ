import { useState, useEffect, useRef, useCallback } from "react";
import { motion } from "framer-motion";
import {
  Mail, XCircle, RefreshCw, Sparkles, Loader2,
  Copy, Check, AlertTriangle,
} from "lucide-react";
import { aiFetch } from "../enhance/ai.js";
import { roleName } from "../role.js";

const formatIDR = (val) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(val || 0);

// ── EMAIL DRAFT GENERATOR ──
export function EmailDraftGenerator({
  candidateName,
  decision,
  decisionColor,
  score = 0,
  salary = 0,
  strengths = [],
  weaknesses = [],
}) {
  const isHire = score >= 3.5;
  const [emailType, setEmailType] = useState(isHire ? "offer" : "rejection");
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);

  useEffect(() => {
    if (!isHire && emailType === "offer") {
      setEmailType("rejection");
      setDraft("");
    }
  }, [isHire, emailType]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  const generateEmail = useCallback(async () => {
    setLoading(true);
    setDraft("");
    setError("");
    setCopied(false);

    const safeScore = Number(score || 0).toFixed(2);
    const name = candidateName || "the candidate";

    const prompts = {
      offer: `Write a professional job offer email in English for a ${roleName()} role at HireIQ. Candidate: ${name}. Score: ${safeScore}/5.00. Salary offered: ${formatIDR(salary)}/month. Key strengths: ${strengths.join(", ") || "N/A"}. Keep it warm, professional, 150 words max. Include subject line.`,
      rejection: `Write a professional, empathetic rejection email in English for a ${roleName()} role at HireIQ. Candidate: ${name}. Score: ${safeScore}/5.00. Areas to improve: ${weaknesses.join(", ") || "general fit"}. Keep dignity, be encouraging, 120 words max. Include subject line.`,
      followup: `Write a professional follow-up email in English requesting a second interview or additional assessment for a ${roleName()} role at HireIQ. Candidate: ${name}. Score: ${safeScore}/5.00. 100 words max. Include subject line.`,
    };

    try {
      const response = await aiFetch("/api/claude", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          messages: [{ role: "user", content: prompts[emailType] }],
        }),
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data?.error?.message || data?.error || `Request failed (${response.status})`);
      }

      const text = data.content?.[0]?.text;
      if (!text) {
        throw new Error("AI returned an empty email draft. Please try again.");
      }

      setDraft(text);
    } catch (e) {
      setError(e?.message || "Failed to generate email draft. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [candidateName, score, salary, strengths, weaknesses, emailType]);

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch {}
  }, [draft]);

  const options = [
    { id: "offer", label: "Offer Letter", icon: Mail, show: isHire },
    { id: "rejection", label: "Rejection", icon: XCircle, show: true },
    { id: "followup", label: "Follow-up", icon: RefreshCw, show: true },
  ].filter((t) => t.show);

  const iconBtn = { display: "inline-flex", alignItems: "center", gap: 6 };

  return (
    <div className="pd-card" style={{ marginBottom: "1rem", textAlign: "left" }}>
      <div
        style={{
          ...iconBtn,
          color: "var(--info-fg)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          fontWeight: 700,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          marginBottom: "0.95rem",
          paddingBottom: "0.5rem",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <Mail size={14} />
        <span>Email Draft Generator</span>
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: "0.9rem", flexWrap: "wrap" }}>
        {options.map(({ id, label, icon: Icon }) => {
          const active = emailType === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => {
                setEmailType(id);
                setDraft("");
                setError("");
              }}
              style={{
                ...iconBtn,
                background: active ? "var(--info-bg)" : "var(--surface-glass)",
                border: `1px solid ${active ? "var(--info-bd)" : "var(--border-subtle)"}`,
                color: active ? "var(--info-fg)" : "var(--n-999)",
                padding: "0.48rem 0.85rem",
                borderRadius: 9,
                cursor: "pointer",
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                fontWeight: active ? 700 : 500,
              }}
            >
              <Icon size={13} />
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={generateEmail}
        disabled={loading}
        style={{
          ...iconBtn,
          width: "100%",
          justifyContent: "center",
          background: loading ? "var(--surface-glass)" : "var(--info-bg)",
          border: `1px solid ${loading ? "var(--border-subtle)" : "var(--info-bd)"}`,
          color: loading ? "var(--n-888)" : "var(--info-fg)",
          padding: "0.75rem",
          borderRadius: 10,
          cursor: loading ? "not-allowed" : "pointer",
          fontFamily: "var(--font-mono)",
          fontSize: "0.76rem",
          fontWeight: 700,
          textTransform: "uppercase",
          letterSpacing: "0.04em",
          marginBottom: draft || error ? "0.9rem" : 0,
        }}
      >
        {loading ? (
          <>
            <Loader2 size={14} className="pd-spinner" />
            <span>Drafting Email...</span>
          </>
        ) : (
          <>
            <Sparkles size={14} />
            <span>Generate Email Draft</span>
          </>
        )}
      </button>

      {error && (
        <div
          style={{
            display: "flex",
            gap: 8,
            alignItems: "center",
            background: "var(--err-bg)",
            border: "1px solid var(--err-bd)",
            color: "var(--err-fg)",
            borderRadius: 10,
            padding: "0.75rem 0.95rem",
            fontSize: "0.8rem",
          }}
        >
          <AlertTriangle size={14} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {draft && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{
            background: "var(--surface-glass)",
            border: "1px solid var(--info-bd)",
            borderRadius: 10,
            padding: "1.1rem",
          }}
        >
          <pre
            style={{
              color: "var(--n-f0eae0)",
              fontSize: "0.84rem",
              lineHeight: 1.65,
              whiteSpace: "pre-wrap",
              fontFamily: "var(--font-sans)",
              margin: "0 0 0.9rem",
            }}
          >
            {draft}
          </pre>
          <button
            type="button"
            onClick={handleCopy}
            style={{
              ...iconBtn,
              background: copied ? "var(--ok-bg)" : "transparent",
              border: `1px solid ${copied ? "var(--ok-bd)" : "var(--info-bd)"}`,
              color: copied ? "var(--ok-fg)" : "var(--info-fg)",
              padding: "0.45rem 0.9rem",
              borderRadius: 8,
              cursor: "pointer",
              fontFamily: "var(--font-mono)",
              fontSize: "0.72rem",
              fontWeight: 600,
              transition: "all 0.2s ease",
            }}
          >
            {copied ? <Check size={13} /> : <Copy size={13} />}
            <span>{copied ? "Copied!" : "Copy Email"}</span>
          </button>
        </motion.div>
      )}
    </div>
  );
}
