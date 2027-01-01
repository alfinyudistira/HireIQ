import React, { useMemo, useState, useRef, useCallback, useEffect } from "react";
import {
  BarChart3, CheckCircle2, TrendingUp, TrendingDown, AlertTriangle,
  Star, Clock, Copy, Check, Trophy, Filter, ChevronDown, Users,
} from "lucide-react";
import { analytics, daysIn } from "./pipeline.js";

/* ─────────────── CONSTANTS ─────────────── */
const AGE_BUCKETS = [
  { id: "fresh",  label: "0–6 hari",    max: 6,  tone: "ok",   icon: CheckCircle2 },
  { id: "warn",   label: "7–13 hari",   max: 13, tone: "warn", icon: Clock },
  { id: "stale",  label: "14+ hari",    max: Infinity, tone: "danger", icon: AlertTriangle },
];

const TONE_COLORS = {
  ok:     "var(--ok-fg)",
  warn:   "var(--warn-fg)",
  danger: "var(--err-fg)",
  gold:   "var(--gold)",
  info:   "var(--info-fg)",
};

/* ─────────────── HELPERS ─────────────── */
function ageBucket(days) {
  return AGE_BUCKETS.find((b) => days <= b.max) || AGE_BUCKETS[AGE_BUCKETS.length - 1];
}

function scoreTone(avg) {
  const n = Number(avg);
  if (!Number.isFinite(n)) return "info";
  if (n >= 4) return "ok";
  if (n >= 3) return "gold";
  if (n >= 2) return "warn";
  return "danger";
}

/* ─────────────── KPI SUMMARY STRIP ─────────────── */
function SummaryStrip({ a, todoBuckets }) {
  const items = [
    {
      label: "Aktif",
      val: a.funnel.reduce((sum, f) => sum + f.reached, 0),
      icon: Users,
      tone: "info",
    },
    {
      label: "Diterima",
      val: a.funnel.find((f) => f.stage.toLowerCase().includes("hired"))?.reached || 0,
      icon: Trophy,
      tone: "ok",
    },
    {
      label: "Perlu follow-up",
      val: a.todo.length,
      icon: AlertTriangle,
      tone: a.todo.length > 5 ? "danger" : a.todo.length > 0 ? "warn" : "ok",
    },
    {
      label: "Skor rata-rata",
      val: (() => {
        const rated = a.sources.filter((s) => s.rated > 0);
        if (!rated.length) return "—";
        const total = rated.reduce((sum, s) => sum + s.avg * s.rated, 0);
        const count = rated.reduce((sum, s) => sum + s.rated, 0);
        return count ? (total / count).toFixed(2) : "—";
      })(),
      icon: Star,
      tone: "gold",
    },
  ];

  return (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))",
        gap: 8,
        marginBottom: "1rem",
      }}
    >
      {items.map(({ label, val, icon: Icon, tone }) => (
        <div
          key={label}
          style={{
            padding: "10px 12px",
            borderRadius: 10,
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: 4,
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontFamily: "var(--font-mono)",
              fontSize: "0.6rem",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--n-888)",
            }}
          >
            <span>{label}</span>
            <Icon size={12} style={{ color: TONE_COLORS[tone] }} />
          </div>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: "1.25rem",
              fontWeight: 700,
              color: TONE_COLORS[tone],
              fontVariantNumeric: "tabular-nums",
              lineHeight: 1.1,
            }}
          >
            {val}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─────────────── FUNNEL SECTION ─────────────── */
function FunnelSection({ a }) {
  const maxReached = Math.max(1, ...a.funnel.map((f) => f.reached));

  return (
    <section aria-label="Corong rekrutmen">
      <h3
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <Filter size={13} style={{ color: "var(--gold)" }} />
        <span>Corong kandidat aktif</span>
      </h3>

      {a.funnel.map((f, i) => {
        const widthPct = Math.max(2, (f.reached / maxReached) * 100);
        const prevReached = i > 0 ? a.funnel[i - 1].reached : null;
        const dropoff =
          prevReached && prevReached > 0
            ? Math.round(((prevReached - f.reached) / prevReached) * 100)
            : null;

        return (
          <div
            key={f.stage}
            style={{
              display: "grid",
              gridTemplateColumns: "88px 1fr 92px",
              gap: 8,
              alignItems: "center",
              marginBottom: 6,
              fontSize: "0.76rem",
            }}
          >
            <span
              style={{
                color: "var(--n-ccc)",
                fontWeight: 500,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
              title={f.stage}
            >
              {f.stage}
            </span>
            <div
              style={{
                height: 12,
                borderRadius: 99,
                background: "rgba(128,128,128,0.18)",
                overflow: "hidden",
              }}
              role="img"
              aria-label={`${f.stage}: ${f.reached} kandidat, ${f.pct}%`}
            >
              <div
                style={{
                  width: `${widthPct}%`,
                  height: "100%",
                  borderRadius: 99,
                  background: "linear-gradient(90deg, var(--gold), #e8835a)",
                  transition: "width 0.6s cubic-bezier(0.22, 1, 0.36, 1)",
                }}
              />
            </div>
            <span
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: "0.72rem",
                color: "var(--n-ccc)",
                fontVariantNumeric: "tabular-nums",
                textAlign: "right",
              }}
            >
              {f.reached}
              {dropoff !== null && dropoff > 0 && (
                <span
                  style={{
                    color: "var(--warn-fg)",
                    marginLeft: 4,
                    fontSize: "0.64rem",
                  }}
                  title={`${dropoff}% drop-off dari tahap sebelumnya`}
                >
                  −{dropoff}%
                </span>
              )}
            </span>
          </div>
        );
      })}

      <small style={{ color: "var(--n-888)", fontSize: "0.7rem" }}>
        {a.rejected} ditolak tidak dihitung di corong.
      </small>
    </section>
  );
}

/* ─────────────── SOURCES SECTION ─────────────── */
function SourcesSection({ a, sort, setSort }) {
  const sortedSources = useMemo(() => {
    const arr = [...a.sources];
    switch (sort) {
      case "quality":
        return arr.sort((x, y) => (Number(y.avg) || 0) - (Number(x.avg) || 0));
      case "hired":
        return arr.sort((x, y) => y.hired - x.hired);
      case "volume":
        return arr.sort((x, y) => y.total - x.total);
      default:
        return arr;
    }
  }, [a.sources, sort]);

  const topSource = useMemo(() => {
    if (!a.sources.length) return null;
    return [...a.sources].sort((x, y) => {
      const sx = (Number(x.avg) || 0) * Math.log10(x.total + 1);
      const sy = (Number(y.avg) || 0) * Math.log10(y.total + 1);
      return sy - sx;
    })[0];
  }, [a.sources]);

  return (
    <section aria-label="Sumber kandidat">
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
          marginBottom: 8,
        }}
      >
        <h3 style={{ display: "inline-flex", alignItems: "center", gap: 6, margin: 0 }}>
          <Trophy size={13} style={{ color: "var(--gold)" }} />
          <span>Kualitas sumber</span>
        </h3>

        <select
          aria-label="Urutkan sumber"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          style={{
            padding: "4px 8px",
            fontSize: "0.68rem",
            borderRadius: 8,
            border: "1px solid var(--border-subtle)",
            background: "var(--surface-elevated)",
            color: "var(--n-ccc)",
            fontFamily: "var(--font-mono)",
            cursor: "pointer",
          }}
        >
          <option value="default">Default</option>
          <option value="quality">Skor tertinggi</option>
          <option value="hired">Diterima terbanyak</option>
          <option value="volume">Volume terbesar</option>
        </select>
      </div>

      <table>
        <thead>
          <tr>
            <th>Sumber</th>
            <th>Jumlah</th>
            <th>Skor</th>
            <th>Diterima</th>
          </tr>
        </thead>
        <tbody>
          {sortedSources.map((s) => {
            const isTop = topSource && s.source === topSource.source;
            const tone = scoreTone(s.avg);
            return (
              <tr
                key={s.source}
                style={{
                  background: isTop ? "var(--gold-soft)" : undefined,
                }}
              >
                <td>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 5,
                    }}
                  >
                    {isTop && (
                      <Trophy
                        size={11}
                        style={{ color: "var(--gold)", flexShrink: 0 }}
                      />
                    )}
                    <span>{s.source}</span>
                  </span>
                </td>
                <td>{s.total}</td>
                <td>
                  {s.rated > 0 ? (
                    <span
                      style={{
                        color: TONE_COLORS[tone],
                        fontWeight: 600,
                        fontFamily: "var(--font-mono)",
                        fontVariantNumeric: "tabular-nums",
                      }}
                    >
                      {s.avg}
                    </span>
                  ) : (
                    <span style={{ color: "var(--n-888)" }}>—</span>
                  )}
                  {s.unscored > 0 && (
                    <small
                      style={{
                        display: "block",
                        opacity: 0.7,
                        fontSize: "0.62rem",
                        color: "var(--n-888)",
                      }}
                    >
                      {s.unscored} belum dinilai
                    </small>
                  )}
                </td>
                <td
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontVariantNumeric: "tabular-nums",
                    color: s.hired > 0 ? "var(--ok-fg)" : "var(--n-888)",
                    fontWeight: s.hired > 0 ? 600 : 400,
                  }}
                >
                  {s.hired}
                </td>
              </tr>
            );
          })}
          {!sortedSources.length && (
            <tr>
              <td
                colSpan={4}
                style={{
                  textAlign: "center",
                  color: "var(--n-888)",
                  padding: "16px 0",
                  fontSize: "0.78rem",
                }}
              >
                Belum ada data sumber.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

/* ─────────────── TODO / ACTION SECTION ─────────────── */
function TodoSection({ a }) {
  /* Group by age bucket */
  const grouped = useMemo(() => {
    const buckets = new Map(AGE_BUCKETS.map((b) => [b.id, []]));
    a.todo.forEach((c) => {
      const days = daysIn(c);
      const bucket = ageBucket(days);
      buckets.get(bucket.id).push({ ...c, days });
    });
    return buckets;
  }, [a.todo]);

  /* Sort each bucket by days descending */
  grouped.forEach((arr) => arr.sort((x, y) => y.days - x.days));

  return (
    <section aria-label="Perlu tindakan">
      <h3
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
        }}
      >
        <AlertTriangle size={13} style={{ color: "var(--warn-fg)" }} />
        <span>Perlu tindakan</span>
      </h3>

      {!a.todo.length ? (
        <p
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 6,
            color: "var(--ok-fg)",
            fontSize: "0.84rem",
            margin: 0,
          }}
        >
          <CheckCircle2 size={15} />
          <span>Tidak ada yang tertahan.</span>
        </p>
      ) : (
        <div style={{ display: "grid", gap: 10 }}>
          {AGE_BUCKETS.map((bucket) => {
            const items = grouped.get(bucket.id);
            if (!items?.length) return null;
            const Icon = bucket.icon;
            return (
              <div key={bucket.id}>
                <div
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 5,
                    fontSize: "0.66rem",
                    fontFamily: "var(--font-mono)",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                    color: TONE_COLORS[bucket.tone],
                    marginBottom: 5,
                    fontWeight: 600,
                  }}
                >
                  <Icon size={11} />
                  <span>{bucket.label}</span>
                  <span
                    style={{
                      background: "var(--surface-glass)",
                      padding: "1px 6px",
                      borderRadius: 99,
                      color: "var(--n-ccc)",
                    }}
                  >
                    {items.length}
                  </span>
                </div>
                <ul
                  style={{
                    margin: 0,
                    paddingLeft: "1rem",
                    display: "grid",
                    gap: 3,
                    fontSize: "0.78rem",
                    color: "var(--n-ccc)",
                    lineHeight: 1.4,
                  }}
                >
                  {items.slice(0, 5).map((c) => (
                    <li key={c.id}>
                      <strong style={{ color: "var(--n-f0eae0)" }}>
                        {c.name}
                      </strong>
                      <span style={{ color: "var(--n-888)" }}>
                        {" · "}
                        {c.stage}
                        {" · "}
                      </span>
                      <span style={{ color: TONE_COLORS[bucket.tone] }}>
                        {c.days}h
                      </span>
                    </li>
                  ))}
                  {items.length > 5 && (
                    <li
                      style={{
                        color: "var(--n-888)",
                        fontSize: "0.7rem",
                        listStyle: "none",
                        marginLeft: "-1rem",
                      }}
                    >
                      +{items.length - 5} lainnya…
                    </li>
                  )}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export default function Analytics({ list = [] }) {
  const [sort, setSort] = useState("default");
  const [copied, setCopied] = useState(false);
  const copyTimer = useRef(null);
  const detailsRef = useRef(null);

  const a = useMemo(() => analytics(list), [list]);

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current);
    },
    []
  );

  /* Copy summary to clipboard */
  const copySummary = useCallback(async () => {
    const lines = [
      "HireIQ — Recruitment Analytics",
      `Generated: ${new Date().toLocaleString("id-ID")}`,
      "",
      "── Funnel ──",
      ...a.funnel.map((f) => `${f.stage}: ${f.reached} (${f.pct}%)`),
      `Rejected: ${a.rejected}`,
      "",
      "── Sources ──",
      ...a.sources.map(
        (s) =>
          `${s.source}: ${s.total} total, avg ${s.rated > 0 ? s.avg : "N/A"}, ${s.hired} hired`
      ),
      "",
      "── Needs Action ──",
      ...(a.todo.length
        ? a.todo.map((c) => `${c.name} (${c.stage}, ${daysIn(c)}d)`)
        : ["None"]),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      if (copyTimer.current) clearTimeout(copyTimer.current);
      copyTimer.current = setTimeout(() => setCopied(false), 2200);
    } catch {}
  }, [a]);

  /* Empty state */
  if (!list.length) {
    return (
      <details className="pd-an" open ref={detailsRef}>
        <summary
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 7,
            cursor: "pointer",
          }}
        >
          <BarChart3 size={15} style={{ color: "var(--gold)" }} />
          <span>Analitik rekrutmen</span>
        </summary>
        <p
          style={{
            color: "var(--n-888)",
            fontSize: "0.82rem",
            textAlign: "center",
            padding: "1rem 0",
            margin: 0,
          }}
        >
          Belum ada kandidat untuk dianalisa.
        </p>
      </details>
    );
  }

  return (
    <details className="pd-an" open ref={detailsRef}>
      <summary
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 7,
          cursor: "pointer",
          listStyle: "none",
          width: "100%",
          justifyContent: "space-between",
          padding: "4px 0",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: 7 }}>
          <BarChart3 size={15} style={{ color: "var(--gold)" }} />
          <span>Analitik rekrutmen</span>
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            copySummary();
          }}
          title="Salin ringkasan analitik"
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "3px 8px",
            borderRadius: 6,
            border: "1px solid var(--border-subtle)",
            background: "var(--surface-glass)",
            color: copied ? "var(--ok-fg)" : "var(--n-ccc)",
            fontFamily: "var(--font-mono)",
            fontSize: "0.64rem",
            cursor: "pointer",
          }}
        >
          {copied ? <Check size={11} /> : <Copy size={11} />}
          <span>{copied ? "Tersalin" : "Salin"}</span>
        </button>
      </summary>

      <SummaryStrip a={a} />

      <div className="pd-grid">
        <FunnelSection a={a} />
        <SourcesSection a={a} sort={sort} setSort={setSort} />
        <TodoSection a={a} />
      </div>
    </details>
  );
}
