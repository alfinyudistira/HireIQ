import React, { useEffect, useState, useDeferredValue } from 'react'
import { motion } from 'framer-motion'
import { STAGES, SOURCES, clean, daysIn, isStale, insights, toCSV, fromCSV } from './pipeline.js'

import Analytics from './Analytics.jsx'
import { useCloud, Account } from './cloud.jsx'

const KEY = 'pulse_pipeline'
const read = () => { try { return (JSON.parse(localStorage.getItem(KEY)) || []).map(c => ({ ...c })) } catch { return [] } }
const blank = { name: '', role: '', score: '', source: 'LinkedIn' }
const demo = () => ['Ayu Lestari', 'Budi Santoso', 'Citra Dewi', 'Dimas Pratama', 'Eka Putri', 'Fajar Nugroho'].map((name, i) =>
  clean({ name, role: i % 2 ? 'Designer' : 'Developer', score: 3 + (i % 3) * .8, source: SOURCES[i % 4], stage: STAGES[i % 5], since: Date.now() - i * 3 * 864e5 }, i))

export default function Pipeline({ showToast }) {
  const [h, setH] = useState(() => ({ past: [], now: read(), next: [] }))
  const [form, setForm] = useState(blank), [error, setError] = useState(''), [q, setQ] = useState(''), [limit, setLimit] = useState(30)
  const query = useDeferredValue(q.toLowerCase())
  const list = h.now
  const [position, setPosition] = useState('')
  const roles = [...new Set(list.map(c => c.role))].sort()
  const inRole = position && roles.includes(position) ? list.filter(c => c.role === position) : list
  const info = insights(inRole)
  const cloud = useCloud(list, rows => setH({ past: [], now: rows ?? read(), next: [] }), showToast)
  useEffect(() => { if (cloud.user) return; try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { showToast('Penyimpanan penuh', '#E8835A') } }, [list])
  const commit = fn => setH(s => ({ past: [...s.past.slice(-29), s.now], now: fn(s.now), next: [] }))
  const undo = () => setH(s => s.past.length ? { past: s.past.slice(0, -1), now: s.past.at(-1), next: [s.now, ...s.next] } : s)
  const redo = () => setH(s => s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s)
  const move = (id, stage) => commit(l => l.map(c => c.id === id && c.stage !== stage ? { ...c, stage, since: Date.now() } : c))

  const add = e => {
    e.preventDefault()
    const c = clean(form)
    if (!c) return setError('Isi nama (min. 2 huruf), posisi, dan skor 0–5.')
    commit(l => [c, ...l]); setForm(blank); setError(''); showToast('Kandidat ditambahkan')
  }
  const download = (name, text, type) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click()
  }
  const excel = async () => {
    try {
      const X = await import('xlsx')
      const book = X.utils.book_new()
      X.utils.book_append_sheet(book, X.utils.json_to_sheet(list.map(({ id, since, ...c }) => ({ ...c, days: daysIn({ since }) }))), 'Pipeline')
      X.writeFile(book, 'pulse-pipeline.xlsx')
    } catch { showToast('Ekspor Excel gagal', '#E8835A') }
  }
  const load = async e => {
    const f = e.target.files[0]; if (!f) return
    try {
      const t = await f.text()
      const raw = /\.json$/i.test(f.name) ? JSON.parse(t) : fromCSV(t)
      const ok = raw.map(clean).filter(Boolean)
      if (!ok.length) throw 0
      commit(l => [...ok, ...l]); showToast(`${ok.length} diimpor, ${raw.length - ok.length} dilewati`)
    } catch { showToast('File tidak valid', '#E8835A') }
    e.target.value = ''
  }
  const shown = inRole.filter(c => `${c.name} ${c.role}`.toLowerCase().includes(query))
  const field = (k, label, props) => <input aria-label={label} placeholder={label} value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} {...props} />

  return (
    <div className="pl">
      <h2>Talent Pipeline</h2>
      <Account cloud={cloud} showToast={showToast} />
      {cloud.loading && <div className="pd-skel" role="status" aria-label="Memuat data" />}
      {cloud.user && read().length > 0 && <button onClick={() => commit(l => [...read().filter(c => !l.some(x => x.id === c.id)), ...l])}>Unggah data lokal ke tim</button>}
      <div className="pl-stats">
        {[['Kandidat', info.total], ['Diterima', info.hired], ['Konversi', info.conversion + '%'], ['Perlu follow-up', info.stale], ['Sumber terbaik', info.best]].map(([k, v]) =>
          <motion.div key={k} whileHover={{ y: -4, rotateX: 8 }}><small>{k}</small><b>{v}</b></motion.div>)}
      </div>
      {list.length > 0 && <>
        <div className="pl-row"><select aria-label="Filter posisi" value={position} onChange={e => setPosition(e.target.value)}><option value="">Semua posisi</option>{roles.map(r => <option key={r}>{r}</option>)}</select></div>
        <Analytics list={inRole} />
      </>}
      <form className="pl-row" onSubmit={add} noValidate>
        {field('name', 'Nama')}{field('role', 'Posisi')}{field('score', 'Skor 0–5', { type: 'number', step: '0.1' })}
        <select aria-label="Sumber" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>
        <button>+ Tambah</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="pl-row">
        <input type="search" aria-label="Cari kandidat" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} />
        <button onClick={undo} disabled={!h.past.length}>↶ Undo</button><button onClick={redo} disabled={!h.next.length}>↷ Redo</button>
        <button onClick={excel} disabled={!list.length}>Excel</button>
        <button onClick={() => download('pulse-pipeline.csv', '\ufeff' + toCSV(list), 'text/csv')} disabled={!list.length}>CSV</button>
        <button onClick={() => download('pulse-pipeline.json', JSON.stringify(list), 'application/json')} disabled={!list.length}>JSON</button>
        <button onClick={() => window.print()}>Cetak / PDF</button>
        <label>Impor CSV/JSON <input type="file" accept=".csv,.json" onChange={load} /></label>
      </div>
      {!list.length ? <div className="pl-empty"><p>Belum ada kandidat.</p><button onClick={() => commit(demo)}>Muat data contoh</button></div> :
        <div className="pl-board">
          {STAGES.map(stage => {
            const items = shown.filter(c => c.stage === stage)
            return (
              <section key={stage} aria-label={stage} onDragOver={e => e.preventDefault()} onDrop={e => move(e.dataTransfer.getData('text'), stage)}>
                <h3>{stage} <small>{items.length}</small></h3>
                {items.slice(0, limit).map(c => (
                  <article key={c.id} draggable onDragStart={e => e.dataTransfer.setData('text', c.id)} className={isStale(c) ? 'stale' : ''}>
                    <strong>{c.name}</strong><small>{c.role} · ★ {c.score} · {daysIn(c)} hari</small>
                    <select aria-label={`Tahap ${c.name}`} value={c.stage} onChange={e => move(c.id, e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</select>
                    <button aria-label={`Hapus ${c.name}`} onClick={() => commit(l => l.filter(x => x.id !== c.id))}>✕</button>
                  </article>
                ))}
                {items.length > limit && <button onClick={() => setLimit(limit + 30)}>Lihat lagi</button>}
              </section>
            )
          })}
        </div>}
    </div>
  )
}
