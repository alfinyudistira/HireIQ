import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Link2, Check, Eye, EyeOff, Share2, AlertTriangle,
  ExternalLink, Lock, Unlock, Copy, QrCode,
} from "lucide-react";

/* ─────────────── ENCODING HELPERS ─────────────── */
/**
 * URL-safe + Unicode-safe base64 encoding.
 * - Handles emoji, non-Latin chars (Indonesian, Japanese, etc.)
 * - No `+`, `/`, `=` in output → safe for URL query params
 */
function encodePayload(obj) {
  try {
    const json = JSON.stringify(obj);
    const utf8 = new TextEncoder().encode(json);
    const bin = Array.from(utf8, (b) => String.fromCharCode(b)).join("");
    return btoa(bin)
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=+$/, "");
  } catch {
    return "";
  }
}

/**
 * Inverse of `encodePayload`.
 * Export ini supaya halaman penerima (receiver) bisa decode.
 */
export function decodeScorecard(encoded) {
  try {
    let padded = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (padded.length % 4) padded += "=";
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function ShareScorecardButton({
  candidate,
  round,
  scores,
  decision,
  interviewer,
  includeInterviewer = true,
}) {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [includeName, setIncludeName] = useState(Boolean(interviewer));

  const timerRef = useRef(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    []
  );

  /* Build share link */
  const shareLink = useMemo(() => {
    try {
      const payload = {
        v: 1, // schema version — future-proof
        c: candidate || "Anonymous",
        r: round,
        s: scores,
        d: decision?.label,
        sc: Number.isFinite(Number(decision?.score))
          ? Number(decision.score).toFixed(2)
          : null,
        i: includeName && includeInterviewer ? interviewer : null,
        t: new Date().toISOString(),
      };
      const encoded = encodePayload(payload);
      if (!encoded) return "";
      return `${window.location.origin}${window.location.pathname}?scorecard=${encoded}`;
    } catch {
      return "";
    }
  }, [candidate, round, scores, decision, interviewer, includeName, includeInterviewer]);

  /* Copy to clipboard */
  const handleCopy = useCallback(async () => {
    if (!shareLink) {
      setCopyError(true);
      return;
    }
    try {
      await navigator.clipboard.writeText(shareLink);
      setCopyError(false);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError(true);
    }
  }, [shareLink]);

  /* Open in new tab */
  const handleOpen = useCallback(() => {
    if (!shareLink) return;
    window.open(shareLink, "_blank", "noopener,noreferrer");
  }, [shareLink]);

  const iconBtn = { display: "inline-flex", alignItems: "center", gap: 6 };

  const payloadSummary = [
    { label: "Candidate", val: candidate || "Anonymous" },
    { label: "Round", val: round || "—" },
    {
      label: "Interviewer",
      val: includeName && interviewer ? interviewer : "— (hidden)",
    },
    { label: "Decision", val: decision?.label || "—" },
    {
      label: "Score",
      val: `${
        Number.isFinite(Number(decision?.score))
          ? Number(decision.score).toFixed(2)
          : "—"
      } / 5.00`,
    },
    { label: "Date", val: new Date().toLocaleDateString("id-ID") },
  ];

  return (
    <div className="pd-card" style={{ marginBottom: "1rem" }}>
      {/* Header */}
      <div
        style={{
          ...iconBtn,
          color: "var(--ok-fg)",
          fontFamily: "var(--font-mono)",
          fontSize: "0.7rem",
          fontWeight: 700,
          letterSpacing: "0.1em",
          textTransform: "uppercase",
          marginBottom: "0.85rem",
          paddingBottom: "0.5rem",
          borderBottom: "1px solid var(--border-subtle)",
        }}
      >
        <Share2 size={14} />
        <span>Share Scorecard</span>
      </div>

      <p
        style={{
          color: "var(--n-999)",
          fontSize: "0.82rem",
          lineHeight: 1.6,
          margin: "0 0 1rem",
        }}
      >
        Generate a read-only snapshot link to share with your hiring committee.
        All data is encoded in the URL — no server required.
      </p>

      {/* Privacy toggle */}
      {interviewer && includeInterviewer && (
        <label
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 12px",
            borderRadius: 10,
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            marginBottom: "0.9rem",
            cursor: "pointer",
            fontSize: "0.78rem",
            color: "var(--n-ccc)",
          }}
        >
          <input
            type="checkbox"
            checked={includeName}
            onChange={(e) => setIncludeName(e.target.checked)}
            style={{ accentColor: "var(--gold)" }}
          />
          {includeName ? <Unlock size={13} /> : <Lock size={13} />}
          <span>
            Include interviewer name in shared link
            {!includeName && (
              <span style={{ color: "var(--n-888)", marginLeft: 4 }}>
                (hidden)
              </span>
            )}
          </span>
        </label>
      )}

      {/* Action buttons */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button
          type="button"
          onClick={handleCopy}
          disabled={!shareLink}
          style={{
            ...iconBtn,
            flex: "1 1 200px",
            justifyContent: "center",
            background: copied ? "var(--ok-bg)" : "var(--gold-soft)",
            border: `1px solid ${copied ? "var(--ok-bd)" : "var(--gold-border)"}`,
            color: copied ? "var(--ok-fg)" : "var(--gold)",
            padding: "0.72rem 1rem",
            borderRadius: 10,
            cursor: shareLink ? "pointer" : "not-allowed",
            fontFamily: "var(--font-mono)",
            fontSize: "0.74rem",
            fontWeight: 700,
            textTransform: "uppercase",
            transition: "all 0.2s ease",
            opacity: shareLink ? 1 : 0.5,
          }}
        >
          {copied ? <Check size={14} /> : <Link2 size={14} />}
          <span>{copied ? "Link Copied!" : "Copy Share Link"}</span>
        </button>

        <button
          type="button"
          onClick={handleOpen}
          disabled={!shareLink}
          title="Buka link di tab baru"
          style={{
            ...iconBtn,
            justifyContent: "center",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            color: "var(--n-ccc)",
            padding: "0.72rem 0.9rem",
            borderRadius: 10,
            cursor: shareLink ? "pointer" : "not-allowed",
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
            opacity: shareLink ? 1 : 0.5,
          }}
        >
          <ExternalLink size={13} />
        </button>

        <button
          type="button"
          onClick={() => setShowPreview((v) => !v)}
          aria-expanded={showPreview}
          style={{
            ...iconBtn,
            justifyContent: "center",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            color: "var(--n-ccc)",
            padding: "0.72rem 1rem",
            borderRadius: 10,
            cursor: "pointer",
            fontFamily: "var(--font-mono)",
            fontSize: "0.72rem",
          }}
        >
          {showPreview ? <EyeOff size={13} /> : <Eye size={13} />}
          <span>{showPreview ? "Hide" : "Preview"}</span>
        </button>
      </div>

      {copyError && (
        <div
          role="alert"
          style={{
            marginTop: 8,
            display: "flex",
            alignItems: "center",
            gap: 6,
            color: "var(--err-fg)",
            fontSize: "0.76rem",
            padding: "6px 10px",
            background: "var(--err-bg)",
            border: "1px solid var(--err-bd)",
            borderRadius: 8,
          }}
        >
          <AlertTriangle size={13} />
          <span>Gagal menyalin link. Coba salin manual dari pratinjau.</span>
        </div>
      )}

      {/* Preview */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            style={{
              marginTop: "0.9rem",
              background: "var(--surface-glass)",
              border: "1px solid var(--border-subtle)",
              borderRadius: 10,
              padding: "1rem",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "0.7rem",
              }}
            >
              <span
                style={{
                  color: "var(--gold)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "0.66rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  fontWeight: 600,
                }}
              >
                Scorecard Snapshot Preview
              </span>
            </div>

            <div style={{ display: "grid", gap: "0.45rem" }}>
              {payloadSummary.map((row) => (
                <div
                  key={row.label}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    gap: 12,
                    fontSize: "0.8rem",
                    borderBottom: "1px solid var(--border-subtle)",
                    paddingBottom: "0.35rem",
                  }}
                >
                  <span
                    style={{
                      color: "var(--n-888)",
                      fontFamily: "var(--font-mono)",
                    }}
                  >
                    {row.label}
                  </span>
                  <span
                    style={{
                      color: "var(--n-f0eae0)",
                      textAlign: "right",
                      wordBreak: "break-word",
                    }}
                  >
                    {row.val}
                  </span>
                </div>
              ))}
            </div>

            {shareLink && (
              <>
                <div
                  style={{
                    marginTop: "0.75rem",
                    padding: "8px 10px",
                    background: "var(--n-0a0a0a)",
                    border: "1px solid var(--border-subtle)",
                    borderRadius: 8,
                    color: "var(--n-888)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.64rem",
                    wordBreak: "break-all",
                    lineHeight: 1.5,
                  }}
                >
                  {shareLink.length > 140
                    ? `${shareLink.slice(0, 140)}…`
                    : shareLink}
                </div>
                <div
                  style={{
                    marginTop: 6,
                    display: "flex",
                    justifyContent: "space-between",
                    color: "var(--n-888)",
                    fontFamily: "var(--font-mono)",
                    fontSize: "0.62rem",
                  }}
                >
                  <span>
                    Length: {shareLink.length.toLocaleString()} chars
                  </span>
                  {shareLink.length > 2000 && (
                    <span style={{ color: "var(--warn-fg)" }}>
                      ⚠ Long URL — some email clients may truncate
                    </span>
                  )}
                </div>
              </>
            )}

            {!shareLink && (
              <div
                style={{
                  marginTop: "0.75rem",
                  color: "var(--err-fg)",
                  fontSize: "0.76rem",
                  fontFamily: "var(--font-mono)",
                }}
              >
                Tidak dapat membuat link — data tidak lengkap.
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
