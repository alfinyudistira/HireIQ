import React, { useEffect, useState, useDeferredValue } from 'react'
import { motion } from 'framer-motion'
import { STAGES, SOURCES, isDemo, demoCandidates, clean, daysIn, isStale, insights, toCSV, fromCSV } from './pipeline.js'

import Analytics from './Analytics.jsx'
import { useCloud, Account } from './cloud.jsx'

const KEY = 'pulse_pipeline'
const read = () => { try { return (JSON.parse(localStorage.getItem(KEY)) || []).map(c => ({ ...c })) } catch { return [] } }
const blank = { name: '', role: '', score: '', source: 'LinkedIn' }
const hasDemoEntry = (arr, d) => arr.some(x => x.id === d.id || (isDemo(x) && x.name === d.name))

export default function Pipeline({ showToast }) {
  const [h, setH] = useState(() => ({ past: [], now: read(), next: [] }))
  const [form, setForm] = useState(blank), [error, setError] = useState(''), [q, setQ] = useState(''), [limit, setLimit] = useState(30)
  const [origin, setOrigin] = useState('all')
  const [position, setPosition] = useState('')
  const query = useDeferredValue(q.toLowerCase())
  const list = h.now
  const demoCount = list.filter(isDemo).length
  const realCount = list.length - demoCount
  const missingDemo = demoCandidates().filter(d => !hasDemoEntry(list, d))
  const inOrigin = origin === 'real' ? list.filter(c => !isDemo(c)) : origin === 'demo' ? list.filter(isDemo) : list
  const roles = [...new Set(inOrigin.map(c => c.role))].sort()
  const inRole = position && roles.includes(position) ? inOrigin.filter(c => c.role === position) : inOrigin
  const info = insights(inRole)
  const cloud = useCloud(list, rows => setH({ past: [], now: rows ?? read(), next: [] }), showToast)
  useEffect(() => { if (cloud.user) return; try { localStorage.setItem(KEY, JSON.stringify(list)) } catch { showToast('Penyimpanan penuh', '#E8835A') } }, [list])
  const commit = fn => setH(s => ({ past: [...s.past.slice(-29), s.now], now: fn(s.now), next: [] }))
  const undo = () => setH(s => s.past.length ? { past: s.past.slice(0, -1), now: s.past.at(-1), next: [s.now, ...s.next] } : s)
  const redo = () => setH(s => s.next.length ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) } : s)
  const move = (id, stage) => commit(l => l.map(c => c.id === id && c.stage !== stage ? { ...c, stage, since: Date.now() } : c))

  const loadDemo = () => {
    if (!missingDemo.length) return showToast('Semua data contoh sudah ada')
    commit(l => [...l, ...demoCandidates().filter(d => !hasDemoEntry(l, d))])
    if (origin === 'real') setOrigin('all')
    showToast(`${missingDemo.length} data contoh dimuat`)
  }
  const clearDemo = () => {
    if (!demoCount) return showToast('Tidak ada data contoh')
    commit(l => l.filter(c => !isDemo(c)))
    if (origin === 'demo') setOrigin('all')
    showToast(`${demoCount} data contoh dihapus (bisa di-Undo)`)
  }
  const add = e => {
    e.preventDefault()
    const c = clean(form)
    if (!c) return setError('Isi nama (min. 2 huruf), posisi, dan skor 0–5 (0 jika belum dinilai).')
    commit(l => [c, ...l]); setForm(blank); setError(''); showToast('Kandidat ditambahkan')
  }
  const download = (name, text, type) => {
    const a = document.createElement('a')
    const url = URL.createObjectURL(new Blob([text], { type }))
    a.href = url; a.download = name; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const excel = async () => {
    try {
      const X = await import('xlsx')
      const book = X.utils.book_new()
      const rows = inRole.map(c => ({
        nama: c.name,
        posisi: c.role,
        skor: c.score > 0 ? c.score : 'Belum dinilai',
        sumber: c.source,
        tahap: c.stage,
        tipe: isDemo(c) ? 'Contoh' : 'Asli',
        hari: daysIn(c),
      }))
      X.utils.book_append_sheet(book, X.utils.json_to_sheet(rows), 'Pipeline')
      X.writeFile(book, 'hireiq-pipeline.xlsx')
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
      {cloud.user && read().length > 0 && <button type="button" onClick={() => commit(l => [...read().filter(c => !l.some(x => x.id === c.id)), ...l])}>Unggah data lokal ke akun</button>}
      <div className="pl-stats">
        {[['Kandidat', info.total], ['Diterima', info.hired], ['Konversi', info.conversion + '%'], ['Perlu follow-up', info.stale], ['Sumber terbaik', info.best]].map(([k, v]) =>
          <motion.div key={k} whileHover={{ y: -4, rotateX: 8 }}><small>{k}</small><b>{v}</b></motion.div>)}
      </div>
      {list.length > 0 && <>
        <div className="pl-row">
          <select aria-label="Filter asal data" value={origin} onChange={e => { setOrigin(e.target.value); setPosition('') }}>
            <option value="all">Semua data ({list.length})</option>
            <option value="real">Pelamar asli ({realCount})</option>
            <option value="demo">Data contoh ({demoCount})</option>
          </select>
          <select aria-label="Filter posisi" value={position} onChange={e => setPosition(e.target.value)}>
            <option value="">Semua posisi</option>
            {roles.map(r => <option key={r}>{r}</option>)}
          </select>
          {origin === 'all' && demoCount > 0 && realCount > 0 && (
            <small style={{ opacity: 0.75 }}>Menampilkan pelamar asli + {demoCount} data contoh.</small>
          )}
        </div>
        {inRole.length > 0 && <Analytics list={inRole} />}
      </>}
      <form className="pl-row" onSubmit={add} noValidate>
        {field('name', 'Nama')}{field('role', 'Posisi')}{field('score', 'Skor 0–5', { type: 'number', step: '0.1', min: '0', max: '5' })}
        <select aria-label="Sumber" value={form.source} onChange={e => setForm({ ...form, source: e.target.value })}>{SOURCES.map(s => <option key={s}>{s}</option>)}</select>
        <button type="submit">+ Tambah</button>
      </form>
      {error && <p role="alert">{error}</p>}
      <div className="pl-row">
        <input type="search" aria-label="Cari kandidat" placeholder="Cari…" value={q} onChange={e => setQ(e.target.value)} />
        <button type="button" onClick={undo} disabled={!h.past.length}>↶ Undo</button>
        <button type="button" onClick={redo} disabled={!h.next.length}>↷ Redo</button>
        <button type="button" onClick={loadDemo} disabled={!missingDemo.length}>+ Muat contoh</button>
        {demoCount > 0 && <button type="button" onClick={clearDemo}>Hapus contoh ({demoCount})</button>}
        <button type="button" onClick={excel} disabled={!inRole.length}>Excel</button>
        <button type="button" onClick={() => download('hireiq-pipeline.csv', '\ufeff' + toCSV(inRole), 'text/csv')} disabled={!inRole.length}>CSV</button>
        <button type="button" onClick={() => download('hireiq-pipeline.json', JSON.stringify(inRole), 'application/json')} disabled={!inRole.length}>JSON</button>
        <button type="button" onClick={() => window.print()}>Cetak / PDF</button>
        <label>Impor CSV/JSON <input type="file" accept=".csv,.json" onChange={load} /></label>
      </div>
      {!list.length ? (
        <div className="pl-empty">
          <p>Belum ada kandidat.</p>
          <button type="button" onClick={loadDemo}>Muat data contoh</button>
        </div>
      ) : !inOrigin.length ? (
        <div className="pl-empty">
          <p>{origin === 'real' ? 'Belum ada pelamar asli. Ubah filter ke Semua data atau hapus data contoh.' : 'Belum ada data contoh di papan.'}</p>
          {origin === 'real'
            ? <button type="button" onClick={() => setOrigin('all')}>Tampilkan semua</button>
            : <button type="button" onClick={loadDemo}>Muat data contoh</button>}
        </div>
      ) : (
        <div className="pl-board">
          {STAGES.map(stage => {
            const items = shown.filter(c => c.stage === stage)
            return (
              <section key={stage} aria-label={stage} onDragOver={e => e.preventDefault()} onDrop={e => { const id = e.dataTransfer.getData('text'); if (id) move(id, stage) }}>
                <h3>{stage} <small>{items.length}</small></h3>
                {items.slice(0, limit).map(c => (
                  <article key={c.id} draggable onDragStart={e => e.dataTransfer.setData('text', c.id)} className={isStale(c) ? 'stale' : ''}>
                    <strong>
                      {c.name}
                      {isDemo(c) && (
                        <span style={{ fontSize: '0.68rem', opacity: 0.78, border: '1px solid currentColor', borderRadius: 4, padding: '0 4px', marginLeft: 6, fontWeight: 600 }}>
                          Contoh
                        </span>
                      )}
                    </strong>
                    <small>{c.role} · {c.score > 0 ? `★ ${c.score}` : 'Belum dinilai'} · {daysIn(c)} hari</small>
                    <select aria-label={`Tahap ${c.name}`} value={c.stage} onChange={e => move(c.id, e.target.value)}>{STAGES.map(s => <option key={s}>{s}</option>)}</select>
                    <button type="button" aria-label={`Hapus ${c.name}`} onClick={() => commit(l => l.filter(x => x.id !== c.id))}>✕</button>
                  </article>
                ))}
                {items.length > limit && <button type="button" onClick={() => setLimit(limit + 30)}>Lihat lagi</button>}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
