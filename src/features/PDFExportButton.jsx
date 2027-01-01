import { useState } from "react";
import { buildPrintContent } from "./buildPrintContent.jsx";

// ── PDF EXPORT ENGINE ──
export function PDFExportButton({ label = "📄 Export Professional PDF", data, type }) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleExport = async () => {
    setLoading(true);

    // Build print-friendly content
    const printContent = buildPrintContent(data, type);

    // Open in new window and print
    const win = window.open("", "_blank");
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>HireIQ — ${type} Report</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&family=DM+Mono:wght@400;700&display=swap');
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { font-family: 'DM Mono', monospace; background: #fff; color: #111; padding: 40px; max-width: 800px; margin: 0 auto; }
          .header { border-bottom: 3px solid #C8A97E; padding-bottom: 20px; margin-bottom: 30px; }
          .logo { font-size: 0.7rem; letter-spacing: 0.2em; text-transform: uppercase; color: #C8A97E; margin-bottom: 8px; }
          .title { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; color: #111; }
          .subtitle { font-size: 0.75rem; color: #888; margin-top: 4px; }
          .section { margin-bottom: 24px; padding: 16px; border: 1px solid #E8E8E8; border-radius: 6px; }
          .section-title { font-size: 0.65rem; letter-spacing: 0.15em; text-transform: uppercase; color: #C8A97E; margin-bottom: 12px; border-bottom: 1px solid #eee; padding-bottom: 8px; }
          .kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
          .kpi { border: 1px solid #E8E8E8; border-radius: 6px; padding: 16px; text-align: center; }
          .kpi-val { font-family: 'Playfair Display', serif; font-size: 2rem; font-weight: 700; color: #C8A97E; }
          .kpi-label { font-size: 0.65rem; text-transform: uppercase; color: #888; margin-top: 4px; }
          .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f5f5f5; font-size: 0.82rem; }
          .badge { display: inline-block; padding: 3px 10px; border-radius: 3px; font-size: 0.7rem; font-weight: 700; border: 1px solid #C8A97E; color: #C8A97E; }
          .bar-wrap { height: 6px; background: #eee; border-radius: 3px; overflow: hidden; margin-top: 4px; }
          .bar-fill { height: 100%; background: #C8A97E; border-radius: 3px; }
          .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #eee; font-size: 0.65rem; color: #aaa; display: flex; justify-content: space-between; }
          .decision-box { border: 2px solid #C8A97E; border-radius: 8px; padding: 20px; text-align: center; margin: 20px 0; }
          .decision-score { font-family: 'Playfair Display', serif; font-size: 3rem; font-weight: 700; color: #C8A97E; }
          .tag { display: inline-block; background: #FFF8F0; border: 1px solid #C8A97E44; color: #C8A97E; padding: 4px 12px; border-radius: 3px; font-size: 0.75rem; font-weight: 700; margin-top: 8px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="logo">✦ HireIQ · HR Technical Analysis</div>
          <div class="title">${type} Report</div>
          <div class="subtitle">Generated ${new Date().toLocaleDateString("id-ID", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</div>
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

    setTimeout(() => {
      win.print();
      setLoading(false);
      setDone(true);
      setTimeout(() => setDone(false), 2500);
    }, 800);
  };

  return (
    <button
      onClick={handleExport}
      disabled={loading}
      style={{
        width: "100%",
        marginTop: "1rem",
        background: done ? "#74C476" : loading ? "#111" : "#C8A97E",
        border: "none",
        color: done ? "#0D0D0D" : loading ? "#555" : "#0D0D0D",
        padding: "1rem",
        borderRadius: 4,
        cursor: loading ? "not-allowed" : "pointer",
        fontFamily: "'DM Mono', monospace",
        fontSize: "0.82rem",
        fontWeight: "bold",
        textTransform: "uppercase",
        transition: "all 0.3s",
        animation: done ? "none" : "pulse-glow 2s infinite",
      }}
    >
      {done ? "✓ PDF Ready — Check Your Print Dialog" : loading ? "⏳ Preparing PDF..." : label}
    </button>
  );
}
