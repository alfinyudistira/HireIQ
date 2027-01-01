import { useState, useMemo, useEffect, useRef } from "react";
import {
  Target, X, Plus, Check, RotateCcw, AlertTriangle,
  ChevronUp, ChevronDown, Star, TrendingUp, Info,
} from "lucide-react";
import {
  TEMPLATES,
  fromTemplate,
  getRole,
  applyRole,
  applySalary,
  salaryOf,
} from "../role.js";

/* ─────────────── CONSTANTS ─────────────── */
const DRAFT_KEY = "pulse_role_draft";

const LEVELS = [
  { id: "entry", label: "Entry", hint: "0–2 tahun" },
  { id: "mid", label: "Mid", hint: "3–5 tahun" },
  { id: "senior", label: "Senior", hint: "5+ tahun" },
];

const LEVEL_COL_LABELS = ["bawah", "tengah", "atas"];

/* ─────────────── HELPERS ─────────────── */
function snapshotRole() {
  const r = getRole();
  return {
    ...r,
    items: r.items || fromTemplate(r.template),
    salary: salaryOf(r),
  };
}

function readDraft() {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === "object" &&
      Array.isArray(parsed.items) &&
      parsed.salary?.idr
    ) {
      return parsed;
    }
  } catch {}
  return null;
}

function writeDraft(draft) {
  try {
    sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  } catch {}
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch {}
}

/* ─────────────── MAIN COMPONENT ─────────────── */
export function RolePicker({ onApply, showToast }) {
  /* Initial draft: from sessionStorage if pending, else current role */
  const [draft, setDraft] = useState(() => {
    const saved = readDraft();
    if (saved) return saved;
    return snapshotRole();
  });

  const [open, setOpen] = useState(false);
  const detailsRef = useRef(null);

  /* Persist draft */
  useEffect(() => {
    const isPending = (() => {
      const current = snapshotRole();
      return JSON.stringify(draft) !== JSON.stringify(current);
    })();
    if (isPending) writeDraft(draft);
    else clearDraft();
  }, [draft]);

  /* Dirty state */
  const isDirty = useMemo(() => {
    const current = snapshotRole();
    return JSON.stringify(draft) !== JSON.stringify(current);
  }, [draft]);

  /* Total weight */
  const totalWeight = useMemo(
    () => draft.items.reduce((sum, c) => sum + (Number(c.weight) || 0), 0),
    [draft.items]
  );

  /* Critical count */
  const criticalCount = useMemo(
    () => draft.items.filter((c) => c.critical).length,
    [draft.items]
  );

  /* Salary warnings */
  const salaryWarnings = useMemo(() => {
    const warnings = [];
    LEVELS.forEach(({ id, label }) => {
      const arr = draft.salary?.idr?.[id];
      if (!Array.isArray(arr) || arr.length < 3) return;
      const [low, mid, high] = arr;
      if (low > mid) warnings.push(`${label}: bawah > tengah`);
      if (mid > high) warnings.push(`${label}: tengah > atas`);
    });
    return warnings;
  }, [draft.salary]);

  /* Validation */
  const errors = useMemo(() => {
    const errs = {};
    if (!draft.name?.trim() || draft.name.trim().length < 2) {
      errs.name = "Nama posisi minimal 2 karakter";
    }
    if (!draft.items?.length) {
      errs.items = "Minimal 1 kompetensi diperlukan";
    }
    if (draft.items?.some((c) => !c.label?.trim())) {
      errs.itemLabels = "Semua kompetensi harus punya nama";
    }
    return errs;
  }, [draft]);

  const hasErrors = Object.keys(errors).length > 0;

  /* Handlers */
  const edit = (n, patch) =>
    setDraft((d) => ({
      ...d,
      items: d.items.map((x, i) => (i === n ? { ...x, ...patch } : x)),
    }));

  const moveItem = (n, dir) => {
    setDraft((d) => {
      const next = [...d.items];
      const target = n + dir;
      if (target < 0 || target >= next.length) return d;
      [next[n], next[target]] = [next[target], next[n]];
      return { ...d, items: next };
    });
  };

  const removeItem = (n) => {
    if (draft.items.length <= 1) {
      showToast?.("Minimal 1 kompetensi harus ada", "var(--warn-fg)");
      return;
    }
    setDraft({ ...draft, items: draft.items.filter((_, i) => i !== n) });
  };

  const resetToTemplate = () => {
    setDraft({
      name: draft.template,
      template: draft.template,
      items: fromTemplate(draft.template),
      salary: draft.salary,
    });
  };

  const save = (e) => {
    e.preventDefault();
    if (hasErrors) {
      const first = Object.values(errors)[0];
      return showToast?.(first, "var(--err-fg)");
    }

    const untouched =
      draft.template === "Digital Marketing" &&
      JSON.stringify(draft.items) === JSON.stringify(fromTemplate(draft.template));

    if (
      !applyRole({
        ...draft,
        name: draft.name.trim(),
        items: untouched ? null : draft.items,
      })
    ) {
      return showToast?.(
        "Isi nama posisi dan minimal 1 kompetensi",
        "var(--err-fg)"
      );
    }

    applySalary(getRole());
    clearDraft();
    onApply?.();
    showToast?.("Posisi diterapkan", "var(--ok-fg)");
    setOpen(false);
    if (detailsRef.current) detailsRef.current.open = false;
  };

  /* ─────────────── RENDER ─────────────── */
  return (
    <details
      ref={detailsRef}
      className="pl pd-role"
      open={open}
      onToggle={(e) => setOpen(e.currentTarget.open)}
      style={{ marginBottom: "1rem" }}
    >
      <summary
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 8,
          cursor: "pointer",
          listStyle: "none",
          padding: "6px 10px",
          borderRadius: 10,
          border: isDirty
            ? "1px solid var(--warn-bd)"
            : "1px solid var(--border-subtle)",
          background: isDirty ? "var(--warn-bg)" : "var(--surface-glass)",
          transition: "background 0.2s ease, border-color 0.2s ease",
        }}
      >
        <Target size={14} style={{ color: "var(--gold)", flexShrink: 0 }} />
        <span style={{ fontSize: "0.85rem" }}>
          Posisi:{" "}
          <strong>{draft.name?.trim() || getRole().name}</strong>{" "}
          <span style={{ color: "var(--n-888)", fontSize: "0.72rem" }}>
            (ubah)
          </span>
        </span>
        {isDirty && (
          <span
            className="pd-badge"
            data-dot="false"
            data-tone="warn"
            style={{ fontSize: "0.58rem", padding: "1px 6px" }}
            title="Ada perubahan belum diterapkan"
          >
            <AlertTriangle size={9} /> Unsaved
          </span>
        )}
      </summary>

      <form onSubmit={save} style={{ marginTop: "0.75rem" }}>
        {/* ── Template + Name ── */}
        <div className="pl-row" style={{ alignItems: "flex-start" }}>
          <div style={{ display: "grid", gap: 4, flex: "1 1 180px" }}>
            <label
              style={{
                fontSize: "0.65rem",
                color: "var(--n-888)",
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Template
            </label>
            <select
              aria-label="Template"
              value={draft.template}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  name: e.target.value,
                  template: e.target.value,
                  items: fromTemplate(e.target.value),
                })
              }
            >
              {Object.keys(TEMPLATES).map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "grid", gap: 4, flex: "1 1 220px" }}>
            <label
              style={{
                fontSize: "0.65rem",
                color: errors.name ? "var(--err-fg)" : "var(--n-888)",
                fontFamily: "var(--font-mono)",
                letterSpacing: "0.08em",
                textTransform: "uppercase",
              }}
            >
              Nama Posisi {errors.name && "⚠"}
            </label>
            <input
              aria-label="Nama posisi"
              aria-invalid={Boolean(errors.name)}
              placeholder="Nama posisi, mis. Kasir"
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              style={{
                borderColor: errors.name ? "var(--err-fg)" : undefined,
              }}
            />
            {errors.name && (
              <span
                style={{
                  fontSize: "0.65rem",
                  color: "var(--err-fg)",
                  fontFamily: "var(--font-sans)",
                }}
              >
                {errors.name}
              </span>
            )}
          </div>
        </div>

        {/* ── Summary bar ── */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 8,
            marginBottom: "0.5rem",
            padding: "6px 10px",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 8,
            fontSize: "0.72rem",
            fontFamily: "var(--font-mono)",
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <Star
              size={12}
              style={{ color: "var(--gold)" }}
              fill={criticalCount > 0 ? "currentColor" : "none"}
            />
            <span style={{ color: "var(--n-ccc)" }}>
              {draft.items.length} kompetensi · {criticalCount} wajib
            </span>
          </div>
          <div
            style={{
              color:
                totalWeight === 100
                  ? "var(--ok-fg)"
                  : totalWeight === 0
                  ? "var(--err-fg)"
                  : "var(--gold)",
              fontWeight: 700,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            Total bobot: {totalWeight}
            {totalWeight === 100 && " ✓"}
          </div>
        </div>

        {/* ── Competency items ── */}
        {draft.items.map((c, n) => {
          const isCritical = Boolean(c.critical);
          const isBlank = !c.label?.trim();
          return (
            <div
              className="pl-row"
              key={n}
              style={{
                background: isCritical ? "var(--gold-soft)" : undefined,
                border: isCritical
                  ? "1px solid var(--gold-border)"
                  : "1px solid var(--border-subtle)",
                borderRadius: 8,
                padding: "6px 8px",
                marginBottom: 4,
                alignItems: "center",
              }}
            >
              {/* Reorder arrows */}
              <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                <button
                  type="button"
                  aria-label="Naikkan urutan"
                  disabled={n === 0}
                  onClick={() => moveItem(n, -1)}
                  style={{
                    padding: 2,
                    background: "transparent",
                    border: "none",
                    color: "var(--n-888)",
                    cursor: n === 0 ? "not-allowed" : "pointer",
                    opacity: n === 0 ? 0.3 : 1,
                    display: "inline-flex",
                  }}
                >
                  <ChevronUp size={11} />
                </button>
                <button
                  type="button"
                  aria-label="Turunkan urutan"
                  disabled={n === draft.items.length - 1}
                  onClick={() => moveItem(n, 1)}
                  style={{
                    padding: 2,
                    background: "transparent",
                    border: "none",
                    color: "var(--n-888)",
                    cursor:
                      n === draft.items.length - 1 ? "not-allowed" : "pointer",
                    opacity: n === draft.items.length - 1 ? 0.3 : 1,
                    display: "inline-flex",
                  }}
                >
                  <ChevronDown size={11} />
                </button>
              </div>

              <input
                aria-label="Kompetensi"
                placeholder="Nama kompetensi"
                value={c.label}
                aria-invalid={isBlank}
                onChange={(e) => edit(n, { label: e.target.value })}
                style={{
                  flex: "2 1 140px",
                  borderColor: isBlank ? "var(--warn-fg)" : undefined,
                }}
              />

              <input
                aria-label="Bobot"
                type="number"
                min="1"
                step="1"
                value={c.weight}
                onChange={(e) => edit(n, { weight: Number(e.target.value) || 1 })}
                style={{ width: 70 }}
                title="Bobot relatif (semakin besar semakin penting)"
              />

              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  fontSize: "0.78rem",
                  color: isCritical ? "var(--gold)" : "var(--n-ccc)",
                  fontWeight: isCritical ? 600 : 400,
                  cursor: "pointer",
                }}
                title="Kompetensi wajib = critical untuk role ini"
              >
                <input
                  type="checkbox"
                  checked={isCritical}
                  onChange={(e) => edit(n, { critical: e.target.checked })}
                />
                Wajib
              </label>

              <button
                type="button"
                aria-label={`Hapus ${c.label || "kompetensi"}`}
                title={
                  draft.items.length <= 1
                    ? "Minimal 1 kompetensi"
                    : `Hapus ${c.label || "kompetensi"}`
                }
                onClick={() => removeItem(n)}
                disabled={draft.items.length <= 1}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "4px 6px",
                  opacity: draft.items.length <= 1 ? 0.3 : 1,
                  cursor:
                    draft.items.length <= 1 ? "not-allowed" : "pointer",
                }}
              >
                <X size={13} />
              </button>
            </div>
          );
        })}

        {/* ── Item labels error ── */}
        {errors.itemLabels && (
          <div
            style={{
              fontSize: "0.7rem",
              color: "var(--warn-fg)",
              fontFamily: "var(--font-sans)",
              marginBottom: 6,
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
          >
            <AlertTriangle size={11} />
            {errors.itemLabels}
          </div>
        )}

        {/* ── Add / Reset row ── */}
        <div className="pl-row" style={{ marginBottom: 8 }}>
          <button
            type="button"
            onClick={() =>
              setDraft({
                ...draft,
                items: [
                  ...draft.items,
                  { label: "", weight: 10, critical: false },
                ],
              })
            }
            style={{ display: "inline-flex", alignItems: "center", gap: 5 }}
          >
            <Plus size={13} />
            <span>Tambah Kompetensi</span>
          </button>

          <button
            type="button"
            onClick={resetToTemplate}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 5,
            }}
            title="Reset ke default template (nama + kompetensi)"
          >
            <RotateCcw size={13} />
            <span>Reset Template</span>
          </button>
        </div>

        {/* ── Salary benchmark ── */}
        <div
          style={{
            marginTop: 8,
            padding: "10px 12px",
            background: "var(--surface-glass)",
            border: "1px solid var(--border-subtle)",
            borderRadius: 10,
          }}
        >
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              fontSize: "0.7rem",
              color: "var(--n-999)",
              marginBottom: 8,
              fontFamily: "var(--font-mono)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
            }}
          >
            <TrendingUp size={12} style={{ color: "var(--gold)" }} />
            <span>Salary Benchmark</span>
            <span
              style={{
                color: "var(--n-666)",
                textTransform: "none",
                letterSpacing: 0,
              }}
            >
              (Juta IDR/bulan — bawah, tengah, atas)
            </span>
          </div>

          {LEVELS.map(({ id, label, hint }) => (
            <div
              className="pl-row"
              key={id}
              style={{
                alignItems: "center",
                marginBottom: 4,
                flexWrap: "nowrap",
              }}
            >
              <span
                style={{
                  minWidth: 90,
                  fontSize: "0.75rem",
                  color: "var(--n-ccc)",
                  display: "inline-flex",
                  flexDirection: "column",
                  lineHeight: 1.2,
                }}
              >
                <strong style={{ fontWeight: 600 }}>{label}</strong>
                <span
                  style={{
                    color: "var(--n-666)",
                    fontSize: "0.62rem",
                    fontFamily: "var(--font-mono)",
                  }}
                >
                  {hint}
                </span>
              </span>
              {draft.salary.idr[id].map((v, i) => (
                <input
                  key={i}
                  type="number"
                  min="0"
                  step="0.5"
                  aria-label={`Gaji ${label} ${LEVEL_COL_LABELS[i]}`}
                  value={v}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      salary: {
                        ...draft.salary,
                        idr: {
                          ...draft.salary.idr,
                          [id]: draft.salary.idr[id].map((x, j) =>
                            j === i ? Number(e.target.value) : x
                          ),
                        },
                      },
                    })
                  }
                  style={{ width: 70 }}
                  title={LEVEL_COL_LABELS[i]}
                />
              ))}
            </div>
          ))}

          {salaryWarnings.length > 0 && (
            <div
              style={{
                marginTop: 8,
                padding: "6px 10px",
                background: "var(--warn-bg)",
                border: "1px solid var(--warn-bd)",
                borderRadius: 6,
                fontSize: "0.72rem",
                color: "var(--warn-fg)",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <AlertTriangle size={12} style={{ flexShrink: 0 }} />
              <span>Range tidak konsisten: {salaryWarnings.join(" · ")}</span>
            </div>
          )}
        </div>

        {/* ── Submit row ── */}
        <div className="pl-row" style={{ marginTop: 12 }}>
          <button
            type="submit"
            disabled={hasErrors}
            aria-disabled={hasErrors}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              background: hasErrors
                ? "var(--surface-glass)"
                : "linear-gradient(125deg, var(--gold), var(--gold-bright))",
              color: hasErrors ? "var(--n-888)" : "#141210",
              border: hasErrors ? "1px solid var(--border-subtle)" : "none",
              fontWeight: 700,
              cursor: hasErrors ? "not-allowed" : "pointer",
              padding: "8px 16px",
            }}
            title={
              hasErrors
                ? Object.values(errors)[0]
                : "Terapkan role & salary untuk semua modul"
            }
          >
            <Check size={13} />
            <span>Terapkan Perubahan</span>
          </button>

          {isDirty && !hasErrors && (
            <span
              style={{
                fontSize: "0.72rem",
                color: "var(--n-999)",
                fontFamily: "var(--font-mono)",
                display: "inline-flex",
                alignItems: "center",
                gap: 5,
              }}
            >
              <Info size={11} />
              Perubahan akan mempengaruhi semua modul
            </span>
          )}
        </div>
      </form>
    </details>
  );
}
