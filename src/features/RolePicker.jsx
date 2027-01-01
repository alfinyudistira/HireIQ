import { useState } from "react";
import { TEMPLATES, fromTemplate, getRole, applyRole, applySalary, salaryOf } from "../role.js";

export function RolePicker({ onApply, showToast }) {
  const start = () => { const r = getRole(); return { ...r, items: r.items || fromTemplate(r.template), salary: salaryOf(r) }; };
  const [draft, setDraft] = useState(start);
  const edit = (n, patch) => setDraft(d => ({ ...d, items: d.items.map((x, i) => i === n ? { ...x, ...patch } : x) }));
  const save = e => {
    e.preventDefault();
    const untouched = draft.template === "Digital Marketing" && JSON.stringify(draft.items) === JSON.stringify(fromTemplate(draft.template));
    if (!applyRole({ ...draft, name: draft.name.trim(), items: untouched ? null : draft.items })) return showToast("Isi nama posisi dan minimal 1 kompetensi", "#E8835A");
    applySalary(getRole()); onApply(); showToast("Posisi diterapkan");
  };
  return (
    <details className="pl pd-role">
      <summary>🎯 Posisi: <strong>{getRole().name}</strong> (ubah)</summary>
      <form onSubmit={save}>
        <div className="pl-row">
          <select aria-label="Template" value={draft.template} onChange={e => setDraft({ name: e.target.value, template: e.target.value, items: fromTemplate(e.target.value), salary: draft.salary })}>
            {Object.keys(TEMPLATES).map(t => <option key={t}>{t}</option>)}
          </select>
          <input aria-label="Nama posisi" placeholder="Nama posisi, mis. Kasir" value={draft.name} onChange={e => setDraft({ ...draft, name: e.target.value })} />
        </div>
        {draft.items.map((c, n) => (
          <div className="pl-row" key={n}>
            <input aria-label="Kompetensi" value={c.label} onChange={e => edit(n, { label: e.target.value })} />
            <input aria-label="Bobot" type="number" min="1" value={c.weight} onChange={e => edit(n, { weight: e.target.value })} />
            <label><input type="checkbox" checked={c.critical} onChange={e => edit(n, { critical: e.target.checked })} /> Wajib</label>
            <button type="button" aria-label={`Hapus ${c.label}`} onClick={() => setDraft({ ...draft, items: draft.items.filter((_, i) => i !== n) })}>✕</button>
          </div>
        ))}
        <p>Benchmark gaji, juta IDR per bulan (bawah, tengah, atas). Ganti dengan data pasar posisi ini.</p>
        {["entry", "mid", "senior"].map(level => (
          <div className="pl-row" key={level}><span>{level}</span>
            {draft.salary.idr[level].map((v, i) => <input key={i} type="number" min="0" step="0.5" aria-label={`Gaji ${level} ${i + 1}`} value={v}
              onChange={e => setDraft({ ...draft, salary: { ...draft.salary, idr: { ...draft.salary.idr, [level]: draft.salary.idr[level].map((x, j) => j === i ? Number(e.target.value) : x) } } })} />)}
          </div>
        ))}
        <div className="pl-row">
          <button type="button" onClick={() => setDraft({ ...draft, items: [...draft.items, { label: "", weight: 10, critical: false }] })}>+ Kompetensi</button>
          <button>Terapkan</button>
        </div>
      </form>
    </details>
  );
}
