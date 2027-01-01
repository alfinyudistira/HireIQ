import { useState, useEffect, useRef, useCallback } from "react";
import { FileDown, Loader2, Check, AlertTriangle, Copy } from "lucide-react";
import { buildPrintContent } from "./buildPrintContent.jsx";

/* ─────────────── PRINT DOCUMENT STYLES ─────────────── */
const PRINT_STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: 'Plus Jakarta Sans', sans-serif;
    background: #fff;
    color: #141210;
    padding: 40px;
    max-width: 820px;
    margin: 0 auto;
    line-height: 1.5;
    -webkit-font-smoothing: antialiased;
  }
  .header { border-bottom: 3px solid #C8A97E; padding-bottom: 20px; margin-bottom: 30px; }
  .logo {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem;
    letter-spacing: 0.18em;
    text-transform: uppercase;
    color: #9c7a49;
    margin-bottom: 8px;
  }
  .title { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; color: #141210; }
  .subtitle { font-family: 'JetBrains Mono', monospace; font-size: 0.75rem; color: #666; margin-top: 4px; }
  .section { margin-bottom: 22px; padding: 16px; border: 1px solid #E8E4DC; border-radius: 8px; break-inside: avoid; }
  .section-title {
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.68rem;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #9c7a49;
    margin-bottom: 12px;
    border-bottom: 1px solid #eee;
    padding-bottom: 8px;
  }
  .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 22px; }
  .kpi { border: 1px solid #E8E4DC; border-radius: 8px; padding: 16px; text-align: center; break-inside: avoid; }
  .kpi-val { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; color: #9c7a49; }
  .kpi-label { font-family: 'JetBrains Mono', monospace; font-size: 0.65rem; text-transform: uppercase; color: #777; margin-top: 4px; }
  .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f2f2f2; font-size: 0.84rem; }
  .row:last-child { border-bottom: none; }
  .badge {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.7rem;
    font-weight: 700;
    border: 1px solid #C8A97E;
    color: #9c7a49;
  }
  .bar-wrap { height: 6px; background: #eee; border-radius: 3px; overflow: hidden; margin-top: 4px; }
  .bar-fill { height: 100%; background: #C8A97E; border-radius: 3px; }
  .footer {
    margin-top: 40px;
    padding-top: 16px;
    border-top: 1px solid #eee;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.65rem;
    color: #999;
    display: flex;
    justify-content: space-between;
  }
  .decision-box { border: 2px solid #C8A97E; border-radius: 10px; padding: 20px; text-align: center; margin: 20px 0; }
  .decision-score { font-family: 'Playfair Display', serif; font-size: 3rem; font-weight: 700; color: #9c7a49; }
  .tag {
    display: inline-block;
    background: #FAF5EC;
    border: 1px solid #E2CFAF;
    color: #9c7a49;
    padding: 4px 12px;
    border-radius: 4px;
    font-family: 'JetBrains Mono', monospace;
    font-size: 0.75rem;
    font-weight: 700;
    margin-top: 8px;
  }

  /* Print-specific overrides */
  @media print {
    @page { margin: 16mm; }
    body { padding: 0; }
    .section, .kpi, .decision-box, .row { break-inside: avoid; }
    .header { page-break-after: avoid; }
    a { color: inherit; text-decoration: none; }
  }
`;

/* ─────────────── MAIN COMPONENT ─────────────── */
export function PDFExportButton({
  label = "Export Professional PDF",
  data,
  type,
  disabled = false,
}) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const timerRef = useRef(null);
  const doneTimerRef = useRef(null);
  const printWinRef = useRef(null);

  /* Cleanup timers + close print window on unmount */
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
    },
    []
  );

  /* Clear error after 6s so it doesn't linger forever */
  useEffect(() => {
    if (!error) return;
    const t = setTimeout(() => setError(""), 6000);
    return () => clearTimeout(t);
  }, [error]);

  const handleExport = useCallback(() => {
    if (loading || disabled) return;
    setError("");
    setLoading(true);

    const win = window.open("", "_blank");
    if (!win) {
      setLoading(false);
      setError("Popup diblokir browser. Izinkan popup untuk mencetak PDF.");
      return;
    }

    const safeType = String(type || "HireIQ").replace(/[<>&"]/g, "");
    const printContent = buildPrintContent(data, type);

    try {
      win.document.write(`
        <!DOCTYPE html>
        <html lang="id">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>HireIQ — ${safeType} Report</title>
          <style>${PRINT_STYLES}</style>
        </head>
        <body>
          <div class="header">
            <div class="logo">HireIQ · HR Technical Analysis</div>
            <div class="title">${safeType} Report</div>
            <div class="subtitle">
              Generated ${new Date().toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </div>
          </div>
          ${printContent}
          <div class="footer">
            <span>HireIQ · Hiring Intelligence Platform</span>
            <span>Confidential · For Internal Use Only</span>
          </div>
        </body>
        </html>
      `);
      win.document.close();

      /* Store ref so user can close window if needed */
      printWinRef.current = win;

      timerRef.current = setTimeout(() => {
        try {
          win.focus();
          win.print();
        } catch (e) {
          // Fallback: window may already be closed by user
          console.warn("Print failed:", e);
        }
        setLoading(false);
        setDone(true);
        if (doneTimerRef.current) clearTimeout(doneTimerRef.current);
        doneTimerRef.current = setTimeout(() => setDone(false), 2600);
      }, 650);
    } catch (e) {
      setLoading(false);
      setError("Gagal membuat dokumen PDF. Coba lagi.");
    }
  }, [data, type, loading, disabled]);

  /* ── Button visual state ── */
  const isDone = done;
  const isLoad = loading;
  const isDisabled = loading || disabled;

  const bg = isDone
    ? "var(--ok-bg)"
    : isLoad
      ? "var(--surface-glass)"
      : disabled
        ? "var(--surface-glass)"
        : "linear-gradient(125deg, var(--gold), var(--gold-bright))";

  const border = isDone
    ? "1px solid var(--ok-bd)"
    : isLoad || disabled
      ? "1px solid var(--border-subtle)"
      : "none";

  const color = isDone
    ? "var(--ok-fg)"
    : isLoad || disabled
      ? "var(--n-888)"
      : "#141210";

  return (
    <div style={{ marginTop: "1rem" }}>
      <button
        type="button"
        onClick={handleExport}
        disabled={isDisabled}
        aria-busy={isLoad}
        style={{
          width: "100%",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 8,
          background: bg,
          border,
          color,
          padding: "0.9rem 1.2rem",
          borderRadius: 12,
          cursor: isDisabled ? "not-allowed" : "pointer",
          fontFamily: "var(--font-sans)",
          fontSize: "0.86rem",
          fontWeight: 700,
          transition: "all 0.2s ease",
          opacity: disabled && !loading ? 0.6 : 1,
        }}
      >
        {isDone ? (
          <>
            <Check size={16} />
            <span>PDF Ready — Check Your Print Dialog</span>
          </>
        ) : isLoad ? (
          <>
            <Loader2 size={16} className="pd-spinner" />
            <span>Preparing PDF...</span>
          </>
        ) : (
          <>
            <FileDown size={16} />
            <span>{label}</span>
          </>
        )}
      </button>

      {error && (
        <div
          role="alert"
          style={{
            marginTop: 8,
            display: "flex",
            alignItems: "flex-start",
            gap: 6,
            color: "var(--err-fg)",
            fontSize: "0.78rem",
            fontFamily: "var(--font-sans)",
            padding: "8px 10px",
            background: "var(--err-bg)",
            border: "1px solid var(--err-bd)",
            borderRadius: 8,
            lineHeight: 1.4,
          }}
        >
          <AlertTriangle size={13} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
