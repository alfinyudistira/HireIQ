import React, { useEffect, useState, useDeferredValue, useMemo, useRef, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Users, UserCheck, TrendingUp, AlertCircle, Award,
  Search, Undo2, Redo2, Plus, Trash2, FileSpreadsheet,
  FileText, FileJson, Printer, Upload, Star, Clock, Sparkles,
  LayoutGrid, List, Copy, Check, X, ChevronDown, Filter,
  ArrowUpDown, AlertTriangle, Eye,
} from 'lucide-react'
import {
  STAGES, SOURCES, isDemo, demoCandidates, clean,
  daysIn, isStale, insights, toCSV, fromCSV,
} from './pipeline.js'
import Analytics from './Analytics.jsx'
import { useCloud, Account } from './cloud.jsx'

const KEY = 'pulse_pipeline'
const VIEW_KEY = 'pulse_pipeline_view'
const SORT_KEY = 'pulse_pipeline_sort'

const read = () => {
  try {
    return (JSON.parse(localStorage.getItem(KEY)) || []).map(c => ({ ...c }))
  } catch {
    return []
  }
}
const readPref = (k, fallback) => {
  try {
    return localStorage.getItem(k) || fallback
  } catch {
    return fallback
  }
}
const writePref = (k, v) => {
  try {
    localStorage.setItem(k, v)
  } catch {}
}

const blank = { name: '', role: '', score: '', source: 'LinkedIn' }
const hasDemoEntry = (arr, d) =>
  arr.some(x => x.id === d.id || (isDemo(x) && x.name === d.name))

const STAT_META = [
  { key: 'total', label: 'Kandidat', icon: Users },
  { key: 'hired', label: 'Diterima', icon: UserCheck },
  { key: 'conversion', label: 'Konversi', icon: TrendingUp, suffix: '%' },
  { key: 'stale', label: 'Perlu follow-up', icon: AlertCircle },
  { key: 'best', label: 'Sumber terbaik', icon: Award },
]

const SORT_OPTIONS = [
  { id: 'newest', label: 'Terbaru', icon: Clock },
  { id: 'score-desc', label: 'Skor tertinggi', icon: Star },
  { id: 'score-asc', label: 'Skor terendah', icon: Star },
  { id: 'name', label: 'Nama A–Z', icon: ArrowUpDown },
  { id: 'stale', label: 'Paling lama', icon: AlertCircle },
]

const sortItems = (items, sortId) => {
  const arr = [...items]
  if (sortId === 'score-desc') return arr.sort((a, b) => b.score - a.score)
  if (sortId === 'score-asc') return arr.sort((a, b) => a.score - b.score)
  if (sortId === 'name') return arr.sort((a, b) => a.name.localeCompare(b.name, 'id'))
  if (sortId === 'stale')
    return arr.sort((a, b) => (a.since || 0) - (b.since || 0))
  return arr.sort((a, b) => (b.createdAt || b.since || 0) - (a.createdAt || a.since || 0))
}

/** Highlight matching substring in text */
function Highlight({ text, query }) {
  if (!query) return text
  const lower = text.toLowerCase()
  const q = query.toLowerCase()
  const idx = lower.indexOf(q)
  if (idx < 0) return text
  return (
    <>
      {text.slice(0, idx)}
      <mark
        style={{
          background: 'var(--gold-soft)',
          color: 'var(--gold)',
          padding: '0 2px',
          borderRadius: 3,
        }}
      >
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </>
  )
}

export default function Pipeline({ showToast }) {
  const [h, setH] = useState(() => ({ past: [], now: read(), next: [] }))
  const [form, setForm] = useState(blank)
  const [error, setError] = useState('')
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(30)
  const [origin, setOrigin] = useState('all')
  const [position, setPosition] = useState('')
  const [dragStage, setDragStage] = useState(null)
  const [view, setView] = useState(() => readPref(VIEW_KEY, 'board'))
  const [sort, setSort] = useState(() => readPref(SORT_KEY, 'newest'))
  const [selected, setSelected] = useState(() => new Set())
  const [confirmClear, setConfirmClear] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [showFilters, setShowFilters] = useState(false)

  const searchRef = useRef(null)
  const nameRef = useRef(null)
  const confirmTimer = useRef(null)
  const copyTimer = useRef(null)

  const query = useDeferredValue(q.toLowerCase())
  const list = h.now
  const demoCount = list.filter(isDemo).length
  const realCount = list.length - demoCount
  const missingDemo = demoCandidates().filter(d => !hasDemoEntry(list, d))
  const inOrigin =
    origin === 'real'
      ? list.filter(c => !isDemo(c))
      : origin === 'demo'
        ? list.filter(isDemo)
        : list
  const roles = [...new Set(inOrigin.map(c => c.role))].sort()
  const inRole =
    position && roles.includes(position)
      ? inOrigin.filter(c => c.role === position)
      : inOrigin
  const info = insights(inRole)

  const cloud = useCloud(
    list,
    rows => setH({ past: [], now: rows ?? read(), next: [] }),
    showToast
  )

  /* Persist view/sort prefs */
  useEffect(() => writePref(VIEW_KEY, view), [view])
  useEffect(() => writePref(SORT_KEY, sort), [sort])

  /* Persist list */
  useEffect(() => {
    if (cloud.user) return
    try {
      localStorage.setItem(KEY, JSON.stringify(list))
    } catch {
      showToast('Penyimpanan penuh', '#E8835A')
    }
  }, [list, cloud.user, showToast])

  /* Keyboard shortcuts (local) */
  useEffect(() => {
    const onKey = e => {
      const t = e.target
      if (
        t instanceof HTMLElement &&
        (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))
      )
        return
      if (e.ctrlKey || e.metaKey) return
      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
      } else if (e.key.toLowerCase() === 'n') {
        e.preventDefault()
        nameRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  /* Cleanup timers */
  useEffect(
    () => () => {
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
      if (copyTimer.current) clearTimeout(copyTimer.current)
    },
    []
  )

  const commit = fn =>
    setH(s => ({ past: [...s.past.slice(-29), s.now], now: fn(s.now), next: [] }))
  const undo = () =>
    setH(s =>
      s.past.length
        ? { past: s.past.slice(0, -1), now: s.past.at(-1), next: [s.now, ...s.next] }
        : s
    )
  const redo = () =>
    setH(s =>
      s.next.length
        ? { past: [...s.past, s.now], now: s.next[0], next: s.next.slice(1) }
        : s
    )
  const move = (id, stage) =>
    commit(l =>
      l.map(c => (c.id === id && c.stage !== stage ? { ...c, stage, since: Date.now() } : c))
    )

  const loadDemo = () => {
    if (!missingDemo.length) return showToast('Semua data contoh sudah ada')
    commit(l => [...l, ...demoCandidates().filter(d => !hasDemoEntry(l, d))])
    if (origin === 'real') setOrigin('all')
    showToast(`${missingDemo.length} data contoh dimuat`)
  }

  const clearDemo = () => {
    if (!demoCount) return showToast('Tidak ada data contoh')
    if (!confirmClear) {
      setConfirmClear(true)
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
      confirmTimer.current = setTimeout(() => setConfirmClear(false), 3500)
      return
    }
    if (confirmTimer.current) clearTimeout(confirmTimer.current)
    setConfirmClear(false)
    commit(l => l.filter(c => !isDemo(c)))
    if (origin === 'demo') setOrigin('all')
    showToast(`${demoCount} data contoh dihapus (bisa di-Undo)`)
  }

  const add = e => {
    e.preventDefault()
    const c = clean(form)
    if (!c) {
      return setError('Isi nama (min. 2 huruf), posisi, dan skor 0–5 (0 jika belum dinilai).')
    }
    commit(l => [c, ...l])
    setForm(blank)
    setError('')
    showToast('Kandidat ditambahkan')
  }

  const download = (name, text, type) => {
    const url = URL.createObjectURL(new Blob([text], { type }))
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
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
    } catch {
      showToast('Ekspor Excel gagal', '#E8835A')
    }
  }

  const load = async e => {
    const f = e.target.files?.[0]
    if (!f) return
    try {
      const t = await f.text()
      const raw = /\.json$/i.test(f.name) ? JSON.parse(t) : fromCSV(t)
      const ok = raw.map(clean).filter(Boolean)
      if (!ok.length) throw new Error('empty')
      commit(l => [...ok, ...l])
      const skipped = raw.length - ok.length
      showToast(
        `${ok.length} diimpor${skipped ? `, ${skipped} dilewati` : ''}`
      )
    } catch {
      showToast('File tidak valid', '#E8835A')
    }
    e.target.value = ''
  }

  /* Selection helpers */
  const toggleSelect = id =>
    setSelected(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const clearSelection = () => setSelected(new Set())

  const deleteSelected = () => {
    if (!selected.size) return
    commit(l => l.filter(c => !selected.has(c.id)))
    showToast(`${selected.size} kandidat dihapus (bisa di-Undo)`)
    clearSelection()
  }

  const moveSelectedTo = stage => {
    if (!selected.size) return
    commit(l =>
      l.map(c => (selected.has(c.id) ? { ...c, stage, since: Date.now() } : c))
    )
    showToast(`${selected.size} dipindah ke ${stage}`)
    clearSelection()
  }

  const copyName = id => {
    const c = list.find(x => x.id === id)
    if (!c) return
    navigator.clipboard.writeText(c.name).then(() => {
      setCopiedId(id)
      if (copyTimer.current) clearTimeout(copyTimer.current)
      copyTimer.current = setTimeout(() => setCopiedId(null), 1600)
      showToast('Nama disalin')
    })
  }

  /* Derived view data */
  const shown = useMemo(
    () =>
      inRole.filter(c =>
        `${c.name} ${c.role}`.toLowerCase().includes(query)
      ),
    [inRole, query]
  )

  const shownSorted = useMemo(() => sortItems(shown, sort), [shown, sort])

  const positionsList = useMemo(
    () => [...new Set([...list.map(c => c.role), ...form.role ? [form.role] : []])].filter(Boolean),
    [list, form.role]
  )

  const iconBtn = { display: 'inline-flex', alignItems: 'center', gap: 6 }

  return (
    <div className="pl">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 16,
        }}
      >
        <div>
          <h2 style={{ marginBottom: 4 }}>Talent Pipeline</h2>
          <small style={{ color: 'var(--n-999)' }}>
            Drag &amp; drop antar tahap · <kbd>/</kbd> cari · <kbd>N</kbd> kandidat baru
          </small>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {demoCount > 0 && (
            <span className="pd-badge" data-tone="gold">
              {realCount} asli · {demoCount} contoh
            </span>
          )}
          <div
            role="group"
            aria-label="Mode tampilan"
            style={{
              display: 'inline-flex',
              border: '1px solid var(--border-subtle)',
              borderRadius: 10,
              overflow: 'hidden',
            }}
          >
            {[
              { id: 'board', icon: LayoutGrid, label: 'Papan' },
              { id: 'list', icon: List, label: 'Daftar' },
            ].map(({ id, icon: Icon, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={view === id}
                onClick={() => setView(id)}
                title={label}
                style={{
                  ...iconBtn,
                  padding: '7px 12px',
                  borderRadius: 0,
                  border: 0,
                  background: view === id ? 'var(--gold-soft)' : 'transparent',
                  color: view === id ? 'var(--gold)' : 'var(--n-999)',
                  fontWeight: view === id ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <Account cloud={cloud} showToast={showToast} />
      {cloud.loading && <div className="pd-skel" role="status" aria-label="Memuat data" />}
      {cloud.user && read().length > 0 && (
        <button
          type="button"
          style={{
            ...iconBtn,
            marginBottom: 12,
            borderColor: 'var(--gold-border)',
            color: 'var(--gold)',
          }}
          onClick={() =>
            commit(l => [...read().filter(c => !l.some(x => x.id === c.id)), ...l])
          }
        >
          <Upload size={14} />
          <span>Unggah data lokal ke akun</span>
        </button>
      )}

      {/* KPI Row */}
      <div className="pl-stats">
        {STAT_META.map(({ key, label, icon: Icon, suffix = '' }) => (
          <motion.div key={key} whileHover={{ y: -3 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 6,
              }}
            >
              <small>{label}</small>
              <Icon
                size={15}
                strokeWidth={1.8}
                style={{ color: 'var(--gold)', opacity: 0.85 }}
              />
            </div>
            <b style={{ fontSize: key === 'best' ? 'clamp(17px, 1.8vw, 22px)' : undefined }}>
              {info[key]}
              {suffix}
            </b>
          </motion.div>
        ))}
      </div>

      {/* Filters & Analytics */}
      {list.length > 0 && (
        <>
          <div className="pl-row" style={{ alignItems: 'center' }}>
            <div style={{ position: 'relative', flex: '1 1 200px', maxWidth: 320 }}>
              <Search
                size={14}
                style={{
                  position: 'absolute',
                  left: 11,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  color: 'var(--n-999)',
                  pointerEvents: 'none',
                }}
              />
              <input
                ref={searchRef}
                type="search"
                aria-label="Cari kandidat"
                placeholder="Cari nama atau posisi... (tekan /)"
                value={q}
                onChange={e => setQ(e.target.value)}
                style={{ width: '100%', paddingLeft: 32 }}
              />
            </div>

            <button
              type="button"
              style={iconBtn}
              onClick={() => setShowFilters(v => !v)}
              aria-expanded={showFilters}
            >
              <Filter size={14} />
              <span>Filter</span>
              <ChevronDown
                size={12}
                style={{
                  transform: showFilters ? 'rotate(180deg)' : 'rotate(0deg)',
                  transition: 'transform 0.2s ease',
                }}
              />
            </button>

            <select
              aria-label="Urutkan"
              value={sort}
              onChange={e => setSort(e.target.value)}
            >
              {SORT_OPTIONS.map(o => (
                <option key={o.id} value={o.id}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                style={{ overflow: 'hidden', marginBottom: 12 }}
              >
                <div
                  className="pd-card"
                  style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}
                >
                  <select
                    aria-label="Filter asal data"
                    value={origin}
                    onChange={e => {
                      setOrigin(e.target.value)
                      setPosition('')
                    }}
                  >
                    <option value="all">Semua data ({list.length})</option>
                    <option value="real">Pelamar asli ({realCount})</option>
                    <option value="demo">Data contoh ({demoCount})</option>
                  </select>

                  <select
                    aria-label="Filter posisi"
                    value={position}
                    onChange={e => setPosition(e.target.value)}
                  >
                    <option value="">Semua posisi</option>
                    {roles.map(r => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>

                  {(origin !== 'all' || position) && (
                    <button
                      type="button"
                      style={iconBtn}
                      onClick={() => {
                        setOrigin('all')
                        setPosition('')
                      }}
                    >
                      <X size={14} />
                      <span>Reset filter</span>
                    </button>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {inRole.length > 0 && <Analytics list={inRole} />}
        </>
      )}

      {/* Add Candidate Card */}
      <form
        className="pd-card"
        onSubmit={add}
        noValidate
        style={{
          marginBottom: 14,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 10,
          alignItems: 'center',
        }}
      >
        <input
          ref={nameRef}
          aria-label="Nama"
          placeholder="Nama kandidat (N)"
          value={form.name}
          onChange={e => setForm({ ...form, name: e.target.value })}
          style={{ flex: '1 1 160px' }}
        />
        <input
          aria-label="Posisi"
          placeholder="Posisi dilamar"
          value={form.role}
          onChange={e => setForm({ ...form, role: e.target.value })}
          list="positions-datalist"
          style={{ flex: '1 1 150px' }}
        />
        <datalist id="positions-datalist">
          {positionsList.map(p => (
            <option key={p} value={p} />
          ))}
        </datalist>
        <input
          aria-label="Skor 0–5"
          placeholder="Skor 0–5"
          type="number"
          step="0.1"
          min="0"
          max="5"
          value={form.score}
          onChange={e => setForm({ ...form, score: e.target.value })}
          style={{ width: 105 }}
        />
        <select
          aria-label="Sumber"
          value={form.source}
          onChange={e => setForm({ ...form, source: e.target.value })}
        >
          {SOURCES.map(s => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          type="submit"
          style={{
            ...iconBtn,
            background: 'linear-gradient(125deg, #c8a97e, #ebd2aa)',
            color: '#141210',
            border: 0,
            fontWeight: 700,
            padding: '9px 16px',
          }}
        >
          <Plus size={15} strokeWidth={2.4} />
          <span>Tambah</span>
        </button>
      </form>

      {error && (
        <p
          role="alert"
          style={{
            color: 'var(--err-fg)',
            fontSize: 'var(--fs-sm)',
            marginTop: -6,
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
          }}
        >
          <AlertTriangle size={14} />
          {error}
        </p>
      )}

      {/* Selection toolbar (only when items selected) */}
      <AnimatePresence>
        {selected.size > 0 && (
          <motion.div
            initial={{ y: -8, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -8, opacity: 0 }}
            style={{
              position: 'sticky',
              top: 8,
              zIndex: 15,
              marginBottom: 12,
              padding: '10px 14px',
              borderRadius: 12,
              border: '1px solid var(--gold-border)',
              background: 'var(--surface-glass-strong)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ fontSize: 'var(--fs-sm)', color: 'var(--gold)' }}>
              {selected.size} dipilih
            </strong>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {STAGES.map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => moveSelectedTo(st)}
                  style={{
                    ...iconBtn,
                    padding: '5px 10px',
                    fontSize: 'var(--fs-xs)',
                  }}
                >
                  → {st}
                </button>
              ))}
            </div>
            <div style={{ flex: 1 }} />
            <button
              type="button"
              style={{
                ...iconBtn,
                borderColor: 'var(--err-bd)',
                color: 'var(--err-fg)',
              }}
              onClick={deleteSelected}
            >
              <Trash2 size={14} />
              <span>Hapus</span>
            </button>
            <button type="button" style={iconBtn} onClick={clearSelection}>
              <X size={14} />
              <span>Batal</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action Toolbar */}
      <div className="pl-row" style={{ alignItems: 'center' }}>
        <button type="button" style={iconBtn} onClick={undo} disabled={!h.past.length}>
          <Undo2 size={14} /> <span>Undo</span>
        </button>
        <button type="button" style={iconBtn} onClick={redo} disabled={!h.next.length}>
          <Redo2 size={14} /> <span>Redo</span>
        </button>
        <button
          type="button"
          style={iconBtn}
          onClick={loadDemo}
          disabled={!missingDemo.length}
        >
          <Sparkles size={14} /> <span>Muat contoh</span>
        </button>
        {demoCount > 0 && (
          <button
            type="button"
            style={{
              ...iconBtn,
              borderColor: confirmClear ? 'var(--err-bd)' : 'var(--warn-bd)',
              background: confirmClear ? 'var(--err-bg)' : undefined,
              color: confirmClear ? 'var(--err-fg)' : 'var(--warn-fg)',
            }}
            onClick={clearDemo}
          >
            {confirmClear ? <AlertTriangle size={14} /> : <Trash2 size={14} />}
            <span>
              {confirmClear ? 'Klik lagi' : `Hapus contoh (${demoCount})`}
            </span>
          </button>
        )}

        <div style={{ flex: 1 }} />

        <button type="button" style={iconBtn} onClick={excel} disabled={!inRole.length}>
          <FileSpreadsheet size={14} /> <span>Excel</span>
        </button>
        <button
          type="button"
          style={iconBtn}
          onClick={() => download('hireiq-pipeline.csv', '\ufeff' + toCSV(inRole), 'text/csv')}
          disabled={!inRole.length}
        >
          <FileText size={14} /> <span>CSV</span>
        </button>
        <button
          type="button"
          style={iconBtn}
          onClick={() =>
            download(
              'hireiq-pipeline.json',
              JSON.stringify(inRole, null, 2),
              'application/json'
            )
          }
          disabled={!inRole.length}
        >
          <FileJson size={14} /> <span>JSON</span>
        </button>
        <button type="button" style={iconBtn} onClick={() => window.print()}>
          <Printer size={14} /> <span>PDF</span>
        </button>
        <label style={{ ...iconBtn, cursor: 'pointer' }}>
          <Upload size={14} />
          <span>Impor</span>
          <input
            type="file"
            accept=".csv,.json"
            onChange={load}
            style={{ display: 'none' }}
          />
        </label>
      </div>

      {/* Board / List / Empty States */}
      {!list.length ? (
        <div className="pd-empty">
          <Users size={30} strokeWidth={1.6} style={{ color: 'var(--gold)' }} />
          <strong style={{ color: 'var(--n-f0eae0)' }}>
            Belum ada kandidat di pipeline
          </strong>
          <span>
            Tambahkan kandidat lewat form di atas atau muat data contoh untuk mencoba.
          </span>
          <button
            type="button"
            onClick={loadDemo}
            style={{
              ...iconBtn,
              marginTop: 6,
              background: 'var(--gold-soft)',
              borderColor: 'var(--gold-border)',
              color: 'var(--gold)',
              fontWeight: 600,
            }}
          >
            <Sparkles size={14} /> <span>Muat data contoh</span>
          </button>
        </div>
      ) : !inOrigin.length ? (
        <div className="pd-empty">
          <span>
            {origin === 'real'
              ? 'Belum ada pelamar asli. Ubah filter ke Semua data atau hapus data contoh.'
              : 'Belum ada data contoh di papan.'}
          </span>
          {origin === 'real' ? (
            <button type="button" onClick={() => setOrigin('all')}>
              Tampilkan semua
            </button>
          ) : (
            <button type="button" onClick={loadDemo}>
              Muat data contoh
            </button>
          )}
        </div>
      ) : view === 'list' ? (
        /* ─── LIST VIEW ─── */
        <div className="pd-card" style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: 'var(--fs-sm)',
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            <thead>
              <tr>
                <th style={{ width: 32 }} />
                {['Nama', 'Posisi', 'Skor', 'Tahap', 'Hari', ''].map(h => (
                  <th
                    key={h}
                    style={{
                      textAlign: 'left',
                      padding: '8px',
                      fontSize: 11,
                      color: 'var(--n-999)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.04em',
                      fontWeight: 500,
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {shownSorted.map(c => {
                const stale = isStale(c)
                return (
                  <tr
                    key={c.id}
                    style={{
                      borderBottom: '1px solid var(--border-subtle)',
                    }}
                  >
                    <td style={{ padding: '8px' }}>
                      <input
                        type="checkbox"
                        aria-label={`Pilih ${c.name}`}
                        checked={selected.has(c.id)}
                        onChange={() => toggleSelect(c.id)}
                      />
                    </td>
                    <td style={{ padding: '8px', fontWeight: 500 }}>
                      <Highlight text={c.name} query={query} />
                      {isDemo(c) && (
                        <span
                          className="pd-badge"
                          data-tone="gold"
                          data-dot="false"
                          style={{ marginLeft: 6, fontSize: 9.5 }}
                        >
                          Contoh
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '8px' }}>
                      <Highlight text={c.role} query={query} />
                    </td>
                    <td style={{ padding: '8px', color: c.score > 0 ? 'var(--gold)' : 'var(--n-999)' }}>
                      {c.score > 0 ? `★ ${c.score}` : '—'}
                    </td>
                    <td style={{ padding: '8px' }}>
                      <select
                        aria-label={`Tahap ${c.name}`}
                        value={c.stage}
                        onChange={e => move(c.id, e.target.value)}
                        style={{ padding: '4px 8px', fontSize: 'var(--fs-xs)' }}
                      >
                        {STAGES.map(s => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </td>
                    <td
                      style={{
                        padding: '8px',
                        color: stale ? 'var(--warn-fg)' : 'var(--n-999)',
                      }}
                    >
                      {daysIn(c)}h
                    </td>
                    <td style={{ padding: '8px' }}>
                      <button
                        type="button"
                        aria-label={`Hapus ${c.name}`}
                        onClick={() => commit(l => l.filter(x => x.id !== c.id))}
                        style={{ padding: '4px 6px', color: 'var(--n-999)' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* ─── BOARD VIEW ─── */
        <div className="pl-board">
          {STAGES.map(stage => {
            const items = shownSorted.filter(c => c.stage === stage)
            const isOver = dragStage === stage
            return (
              <section
                key={stage}
                aria-label={stage}
                onDragOver={e => {
                  e.preventDefault()
                  if (dragStage !== stage) setDragStage(stage)
                }}
                onDragLeave={e => {
                  if (!e.currentTarget.contains(e.relatedTarget)) setDragStage(null)
                }}
                onDrop={e => {
                  e.preventDefault()
                  setDragStage(null)
                  const id = e.dataTransfer.getData('text')
                  if (id) move(id, stage)
                }}
                style={{
                  borderColor: isOver ? 'var(--gold)' : undefined,
                  background: isOver ? 'var(--gold-soft)' : undefined,
                  transition: 'border-color 0.18s ease, background-color 0.18s ease',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 10,
                    paddingBottom: 8,
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <h3 style={{ margin: 0, fontSize: '0.86rem', fontWeight: 600 }}>
                    {stage}
                  </h3>
                  <span
                    className="pd-badge"
                    data-dot="false"
                    data-tone={items.length ? 'gold' : undefined}
                  >
                    {items.length}
                  </span>
                </div>

                {items.slice(0, limit).map(c => {
                  const stale = isStale(c)
                  const isSelected = selected.has(c.id)
                  const scorePct = (c.score / 5) * 100
                  return (
                    <article
                      key={c.id}
                      draggable
                      onDragStart={e => e.dataTransfer.setData('text', c.id)}
                      onDragEnd={() => setDragStage(null)}
                      className={stale ? 'stale' : ''}
                      style={{
                        outline: isSelected
                          ? '2px solid var(--gold)'
                          : undefined,
                      }}
                    >
                      <strong
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: '0.9rem',
                        }}
                      >
                        <span
                          style={{
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            flex: 1,
                          }}
                        >
                          <input
                            type="checkbox"
                            aria-label={`Pilih ${c.name}`}
                            checked={isSelected}
                            onChange={() => toggleSelect(c.id)}
                            onClick={e => e.stopPropagation()}
                            style={{ marginRight: 6 }}
                          />
                          <Highlight text={c.name} query={query} />
                        </span>
                        <button
                          type="button"
                          aria-label={`Salin nama ${c.name}`}
                          title="Salin nama"
                          onClick={e => {
                            e.stopPropagation()
                            copyName(c.id)
                          }}
                          style={{
                            padding: 3,
                            background: 'transparent',
                            border: 0,
                            color: 'var(--n-999)',
                            cursor: 'pointer',
                          }}
                        >
                          {copiedId === c.id ? (
                            <Check size={12} color="var(--ok-fg)" />
                          ) : (
                            <Copy size={12} />
                          )}
                        </button>
                        {isDemo(c) && (
                          <span
                            className="pd-badge"
                            data-tone="gold"
                            data-dot="false"
                            style={{ fontSize: 9.5, padding: '1px 6px' }}
                          >
                            Contoh
                          </span>
                        )}
                      </strong>

                      <small
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span>{c.role}</span>
                        <span>·</span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            color: c.score > 0 ? 'var(--gold)' : undefined,
                          }}
                        >
                          {c.score > 0 ? (
                            <>
                              <Star size={11} fill="currentColor" />
                              {c.score}
                            </>
                          ) : (
                            'Belum dinilai'
                          )}
                        </span>
                        <span>·</span>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            color: stale ? 'var(--warn-fg)' : undefined,
                          }}
                          title={
                            stale
                              ? `Sudah ${daysIn(c)} hari di tahap ini — perlu follow-up`
                              : `${daysIn(c)} hari di tahap ini`
                          }
                        >
                          <Clock size={11} />
                          {daysIn(c)}h
                        </span>
                      </small>

                      {/* Score progress bar */}
                      {c.score > 0 && (
                        <div
                          aria-hidden="true"
                          style={{
                            height: 3,
                            borderRadius: 2,
                            background: 'rgba(128,128,128,0.18)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              height: '100%',
                              width: `${scorePct}%`,
                              background:
                                c.score >= 4
                                  ? 'var(--ok-fg)'
                                  : c.score >= 2.5
                                    ? 'var(--gold)'
                                    : 'var(--warn-fg)',
                              transition: 'width 0.4s ease',
                            }}
                          />
                        </div>
                      )}

                      <select
                        aria-label={`Tahap ${c.name}`}
                        value={c.stage}
                        onChange={e => move(c.id, e.target.value)}
                      >
                        {STAGES.map(s => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>

                      <button
                        type="button"
                        aria-label={`Hapus ${c.name}`}
                        title={`Hapus ${c.name}`}
                        onClick={() => commit(l => l.filter(x => x.id !== c.id))}
                        style={{
                          padding: '6px 8px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--n-999)',
                        }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </article>
                  )
                })}

                {items.length > limit && (
                  <button
                    type="button"
                    style={{ width: '100%', marginTop: 4 }}
                    onClick={() => setLimit(limit + 30)}
                  >
                    Lihat lagi ({items.length - limit})
                  </button>
                )}
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
