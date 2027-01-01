import React from 'react'
import { analytics, daysIn } from './pipeline.js'

export default function Analytics({ list }) {
  const a = analytics(list)
  return (
    <details className="pd-an" open>
      <summary>📊 Analitik rekrutmen</summary>
      <div className="pd-grid">
        <section aria-label="Corong rekrutmen">
          <h3>Corong kandidat aktif</h3>
          {a.funnel.map(f => (
            <div key={f.stage} className="pd-bar"><span>{f.stage}</span><i><b style={{ width: f.pct + '%' }} /></i><span>{f.reached} · {f.pct}%</span></div>))}
          <small>{a.rejected} ditolak tidak dihitung di corong.</small>
        </section>
        <section aria-label="Sumber kandidat">
          <h3>Kualitas sumber</h3>
          <table>
            <thead><tr><th>Sumber</th><th>Jumlah</th><th>Skor rata-rata</th><th>Diterima</th></tr></thead>
            <tbody>
              {a.sources.map(s => (
                <tr key={s.source}>
                  <td>{s.source}</td>
                  <td>{s.total}</td>
                  <td>
                    {s.rated > 0 ? s.avg : '—'}
                    {s.unscored > 0 && <small style={{ display: 'block', opacity: 0.7 }}>{s.unscored} belum dinilai</small>}
                  </td>
                  <td>{s.hired}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section aria-label="Perlu tindakan">
          <h3>Perlu tindakan</h3>
          {a.todo.length ? <ul>{a.todo.map(c => <li key={c.id}>{c.name}: {c.stage}, sudah {daysIn(c)} hari</li>)}</ul> : <p>Tidak ada yang tertahan. 🎉</p>}
        </section>
      </div>
    </details>)
}
