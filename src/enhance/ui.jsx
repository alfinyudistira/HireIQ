import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react'
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion'
import {
  Megaphone, Magnet, Zap, Filter, Banknote, ClipboardCheck,
  Globe, CalendarDays, MessageSquareQuote, TrendingUp,
  PanelLeftClose, PanelLeftOpen, Sun, Moon, Undo2, Redo2,
  FileSpreadsheet, FileJson, Upload, Search, AlertTriangle,
  RotateCcw, CornerDownLeft, Copy, Check, X, Printer,
} from 'lucide-react'
import { validStats, toCSV } from './stats.js'
import './theme.css'

/* ─────────────── CONSTANTS ─────────────── */
const TABS = [
  ['jobs', Megaphone, 'Lowongan', 'Hiring'],
  ['pipeline', Magnet, 'Talent Pipeline', 'Hiring'],
  ['calculator', Zap, 'Fit Calculator', 'Hiring'],
  ['funnel', Filter, 'Hiring Funnel', 'Hiring'],
  ['salary', Banknote, 'Salary Bench', 'Hiring'],
  ['scorecard', ClipboardCheck, 'Scorecard', 'Hiring'],
  ['di', Globe, 'D&I Dashboard', 'People'],
  ['onboarding', CalendarDays, 'Onboarding', 'People'],
  ['questions', MessageSquareQuote, 'Question Bank', 'People'],
  ['bi', TrendingUp, 'Executive BI', 'Analytics'],
]

const pillSpring = { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }

const isMac =
  typeof navigator !== 'undefined' &&
  /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '')
const MOD = isMac ? '⌘' : 'Ctrl'

/* ─────────────── HELPERS ─────────────── */
const storage = {
  get(key) {
    try { return localStorage.getItem(key) } catch { return null }
  },
  set(key, val) {
    try { localStorage.setItem(key, val); return true } catch { return false }
  },
}

/** Fuzzy subsequence scorer — "pipl" matches "Talent Pipeline" */
function fuzzyScore(query, label) {
  const q = query.toLowerCase().trim()
  const l = label.toLowerCase()
  if (!q) return { score: 0, match: true }
  const direct = l.indexOf(q)
  if (direct >= 0) return { score: 1000 - direct, match: true }
  let qi = 0, score = 0, last = -1, streak = 0
  for (let i = 0; i < l.length && qi < q.length; i++) {
    if (l[i] === q[qi]) {
      streak = i === last + 1 ? streak + 1 : 1
      score += 10 + streak * 5
      last = i
      qi++
    }
  }
  return { score, match: qi === q.length }
}

function save(name, text, mime = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const isEditable = el =>
  el instanceof HTMLElement &&
  (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))

/* ─────────────── SIDEBAR ─────────────── */
export function Sidebar({ active, setActive }) {
  const [min, setMin] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 800 : false
  )

  return (
    <nav className={'pd-side' + (min ? ' min' : '')} aria-label="Menu utama">
      <button
        type="button"
        onClick={() => setMin(v => !v)}
        aria-expanded={!min}
        aria-label={min ? 'Perluas menu' : 'Ciutkan menu'}
        title={min ? 'Perluas menu' : 'Ciutkan menu'}
      >
        <b aria-hidden="true">
          {min ? <PanelLeftOpen size={17} strokeWidth={1.8} /> : <PanelLeftClose size={17} strokeWidth={1.8} />}
        </b>
        <span>Ciutkan</span>
      </button>

      {TABS.map(([id, Icon, label, category]) => {
        const isActive = active === id
        return (
          <button
            key={id}
            type="button"
            onClick={() => setActive(id)}
            aria-current={isActive ? 'page' : undefined}
            aria-label={`${label} — kategori ${category}`}
            title={min ? label : undefined}
          >
            {isActive && <motion.i layoutId="pd-pill" transition={pillSpring} />}
            <b aria-hidden="true" style={{ display: 'inline-flex', alignItems: 'center' }}>
              <Icon size={17} strokeWidth={isActive ? 2.1 : 1.75} />
            </b>
            <span>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}

/* ─────────────── TILT ─────────────── */
export function Tilt({ children, intensity = 5, disableOnTouch = true }) {
  const reduce = useReducedMotion()
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 180, damping: 22 })
  const y = useSpring(rawY, { stiffness: 180, damping: 22 })

  const isTouch =
    typeof window !== 'undefined' && ('ontouchstart' in window || navigator.maxTouchPoints > 0)

  if (reduce || (disableOnTouch && isTouch)) return children

  return (
    <div
      onPointerMove={e => {
        if (e.pointerType === 'touch') return
        rawX.set((0.5 - e.clientY / window.innerHeight) * intensity)
        rawY.set((e.clientX / window.innerWidth - 0.5) * intensity)
      }}
      onPointerLeave={() => {
        rawX.set(0)
        rawY.set(0)
      }}
    >
      <motion.div style={{ rotateX: x, rotateY: y, transformPerspective: 1200 }}>
        {children}
      </motion.div>
    </div>
  )
}

/* ─────────────── UNDO / REDO ─────────────── */
export function useUndo(value, setValue) {
  const past = useRef([])
  const future = useRef([])
  const prev = useRef(value)
  const skip = useRef(false)
  const [, tick] = useState(0)

  useEffect(() => {
    if (prev.current === value) return
    if (!skip.current) {
      past.current = [...past.current.slice(-49), prev.current]
      future.current = []
    }
    skip.current = false
    prev.current = value
    storage.set('pulse_stats', JSON.stringify(value))
    tick(n => n + 1)
  }, [value])

  const move = useCallback(
    (from, to) => () => {
      if (!from.current.length) return
      to.current.push(value)
      skip.current = true
      setValue(from.current.pop())
    },
    [value, setValue]
  )

  return {
    undo: move(past, future),
    redo: move(future, past),
    canUndo: past.current.length > 0,
    canRedo: future.current.length > 0,
    clear: useCallback(() => {
      past.current = []
      future.current = []
      tick(n => n + 1)
    }, []),
  }
}

/* ─────────────── TOOLS TOOLBAR ─────────────── */
export function Tools({ stats, setStats, history, showToast }) {
  const [light, setLight] = useState(() => {
    const stored = storage.get('pulse_theme')
    if (stored) return stored === 'light'
    return (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-color-scheme: light)').matches === true
    )
  })

  useEffect(() => {
    const mode = light ? 'light' : 'dark'
    document.documentElement.dataset.theme = mode
    storage.set('pulse_theme', mode)
  }, [light])

  // Global Cmd/Ctrl+Z / Cmd/Ctrl+Shift+Z (skip when typing)
  useEffect(() => {
    const onKey = e => {
      if (isEditable(e.target)) return
      if (!(e.ctrlKey || e.metaKey)) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) {
        e.preventDefault()
        history.undo()
      } else if ((k === 'z' && e.shiftKey) || k === 'y') {
        e.preventDefault()
        history.redo()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [history])

  const load = async e => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 2 * 1024 * 1024) {
      showToast('File terlalu besar (maks 2 MB)', 'var(--err-fg)')
      e.target.value = ''
      return
    }
    try {
      const s = JSON.parse(await file.text())
      if (!validStats(s)) throw new Error('invalid')
      setStats(s)
      showToast('Data berhasil diimpor')
    } catch {
      showToast('File JSON tidak valid', 'var(--warn-fg)')
    }
    e.target.value = ''
  }

  const btnStyle = { display: 'inline-flex', alignItems: 'center', gap: 6 }

  return (
    <div className="pd-tools" role="toolbar" aria-label="Alat">
      <button
        type="button"
        style={btnStyle}
        onClick={() => setLight(v => !v)}
        aria-pressed={light}
        data-tip={light ? 'Ganti ke Dark Mode' : 'Ganti ke Light Mode'}
      >
        {light ? <Moon size={14} strokeWidth={1.9} /> : <Sun size={14} strokeWidth={1.9} />}
        <span>{light ? 'Dark' : 'Light'}</span>
      </button>

      <button
        type="button"
        style={btnStyle}
        onClick={history.undo}
        disabled={!history.canUndo}
        data-tip={`Batalkan (${MOD}+Z)`}
      >
        <Undo2 size={14} strokeWidth={1.9} />
        <span>Undo</span>
      </button>

      <button
        type="button"
        style={btnStyle}
        onClick={history.redo}
        disabled={!history.canRedo}
        data-tip={`Ulangi (${MOD}+⇧+Z)`}
      >
        <Redo2 size={14} strokeWidth={1.9} />
        <span>Redo</span>
      </button>

      <button
        type="button"
        style={btnStyle}
        onClick={() => save('hireiq-stats.csv', toCSV(stats), 'text/csv;charset=utf-8')}
        data-tip="Unduh CSV"
      >
        <FileSpreadsheet size={14} strokeWidth={1.9} />
        <span>CSV</span>
      </button>

      <button
        type="button"
        style={btnStyle}
        onClick={() => save('hireiq-stats.json', JSON.stringify(stats, null, 2), 'application/json')}
        data-tip="Unduh JSON"
      >
        <FileJson size={14} strokeWidth={1.9} />
        <span>JSON</span>
      </button>

      <label style={btnStyle} data-tip="Impor backup JSON (maks 2 MB)">
        <Upload size={14} strokeWidth={1.9} />
        <span>Impor</span>
        <input type="file" accept=".json,application/json" onChange={load} />
      </label>

      <button
        type="button"
        style={btnStyle}
        onClick={() => window.print()}
        data-tip="Cetak halaman"
      >
        <Printer size={14} strokeWidth={1.9} />
        <span>Cetak</span>
      </button>
    </div>
  )
}

/* ─────────────── ERROR BOUNDARY ─────────────── */
export class Boundary extends React.Component {
  state = { error: false, errorMessage: '', copied: false }

  static getDerivedStateFromError(error) {
    return { error: true, errorMessage: error?.message || String(error) || 'Unknown error' }
  }

  componentDidCatch(error, info) {
    console.error('[Boundary]', error, info?.componentStack)
  }

  copyError = async () => {
    const text =
      `Error: ${this.state.errorMessage}\n` +
      `UA: ${navigator.userAgent}\n` +
      `Time: ${new Date().toISOString()}`
    try {
      await navigator.clipboard.writeText(text)
      this.setState({ copied: true })
      setTimeout(() => this.setState({ copied: false }), 2000)
    } catch {
      /* clipboard not available */
    }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <div
        role="alert"
        className="pd-empty"
        style={{ margin: '24px auto', maxWidth: 480, color: 'var(--n-f0eae0)' }}
      >
        <AlertTriangle size={28} color="var(--warn-fg)" strokeWidth={1.7} />
        <strong style={{ fontSize: 'var(--fs-md)' }}>Halaman ini gagal dimuat</strong>
        <span style={{ color: 'var(--n-999)', fontSize: 'var(--fs-sm)' }}>
          Terjadi kendala saat menampilkan komponen. Coba muat ulang bagian ini.
        </span>

        <details style={{ fontSize: 'var(--fs-xs)', color: 'var(--n-999)', maxWidth: '100%' }}>
          <summary style={{ cursor: 'pointer' }}>Detail error</summary>
          <code
            style={{
              display: 'block',
              marginTop: 8,
              padding: 10,
              background: 'var(--surface-glass)',
              border: '1px solid var(--border-subtle)',
              borderRadius: 8,
              fontSize: 11,
              wordBreak: 'break-word',
              textAlign: 'left',
              fontFamily: 'var(--font-mono)',
            }}
          >
            {this.state.errorMessage}
          </code>
        </details>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            onClick={() => this.setState({ error: false, errorMessage: '' })}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              borderRadius: 10,
              border: '1px solid var(--gold-border)',
              background: 'var(--gold-soft)',
              color: 'var(--gold)',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <RotateCcw size={14} />
            <span>Coba lagi</span>
          </button>

          <button
            type="button"
            onClick={this.copyError}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 16px',
              borderRadius: 10,
              border: '1px solid var(--border-subtle)',
              background: 'var(--surface-glass)',
              color: 'var(--n-ccc)',
              fontWeight: 500,
              cursor: 'pointer',
            }}
          >
            {this.state.copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{this.state.copied ? 'Tersalin' : 'Salin error'}</span>
          </button>
        </div>
      </div>
    )
  }
}

/* ─────────────── COMMAND PALETTE ─────────────── */
export function Palette({ setActive }) {
  const ref = useRef(null)
  const inputRef = useRef(null)
  const [q, setQ] = useState('')
  const [idx, setIdx] = useState(0)
  const [recent, setRecent] = useState(() => {
    try {
      const stored = storage.get('hireiq_recent_tabs')
      return stored ? JSON.parse(stored) : []
    } catch {
      return []
    }
  })

  const list = useMemo(() => {
    const query = q.trim()
    if (!query) return TABS
    return TABS
      .map(tab => ({ tab, ...fuzzyScore(query, tab[2]) }))
      .filter(x => x.match)
      .sort((a, b) => b.score - a.score)
      .map(x => x.tab)
  }, [q])

  const listRef = useRef(list)
  listRef.current = list

  const recentSet = useMemo(() => new Set(recent), [recent])

  const open = useCallback(() => {
    setQ('')
    setIdx(0)
    if (ref.current && !ref.current.open) ref.current.showModal()
  }, [])

  const go = useCallback(
    id => {
      setActive(id)
      setRecent(prev => {
        const next = [id, ...prev.filter(x => x !== id)].slice(0, 3)
        storage.set('hireiq_recent_tabs', JSON.stringify(next))
        return next
      })
      ref.current?.close()
    },
    [setActive]
  )

  useEffect(() => {
    const onGlobalKey = e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        open()
      }
    }
    window.addEventListener('keydown', onGlobalKey)
    return () => window.removeEventListener('keydown', onGlobalKey)
  }, [open])

  useEffect(() => {
    setIdx(0)
  }, [q])

  useEffect(() => {
    const el = ref.current?.querySelector('[data-selected="true"]')
    el?.scrollIntoView({ block: 'nearest' })
  }, [idx])

  const onDialogKeyDown = e => {
    e.stopPropagation()
    const len = listRef.current.length
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setIdx(i => (len ? (i + 1) % len : 0))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setIdx(i => (len ? (i - 1 + len) % len : 0))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setIdx(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setIdx(len ? len - 1 : 0)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const id = listRef.current[idx]?.[0]
      if (id) go(id)
    }
  }

  return (
    <>
      <button
        type="button"
        className="pd-fab"
        onClick={open}
        style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}
      >
        <Search size={14} strokeWidth={2} />
        <span>Cari menu</span>
        <kbd>{MOD} K</kbd>
      </button>

      <dialog
        ref={ref}
        className="pd-pal"
        aria-label="Cari menu"
        onKeyDown={onDialogKeyDown}
        onClick={e => {
          if (e.target === ref.current) ref.current.close()
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <Search size={16} style={{ color: 'var(--gold)', flex: 'none' }} />
          <input
            ref={inputRef}
            autoFocus
            aria-label="Cari menu"
            placeholder="Ketik nama menu atau fitur..."
            value={q}
            onChange={e => setQ(e.target.value)}
            style={{ marginBottom: 0, flex: 1 }}
          />
          {q && (
            <button
              type="button"
              aria-label="Bersihkan pencarian"
              onClick={() => {
                setQ('')
                inputRef.current?.focus()
              }}
              style={{
                width: 'auto',
                flex: 'none',
                marginTop: 0,
                padding: 6,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'transparent',
                border: 0,
                color: 'var(--n-999)',
                cursor: 'pointer',
              }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div
          role="listbox"
          aria-label={`${list.length} menu ditemukan`}
          style={{ maxHeight: '50vh', overflowY: 'auto' }}
        >
          {list.map(([id, Icon, label, category], i) => {
            const selected = i === idx
            const isRecent = recentSet.has(id)
            return (
              <button
                key={id}
                type="button"
                role="option"
                aria-selected={selected}
                data-selected={selected}
                onMouseEnter={() => setIdx(i)}
                onClick={() => go(id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: selected ? 'var(--gold-soft)' : undefined,
                  color: selected ? 'var(--gold)' : undefined,
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                  <Icon size={16} strokeWidth={1.85} />
                  <span>{label}</span>
                </span>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 11,
                    color: 'var(--n-999)',
                  }}
                >
                  {isRecent && !q && (
                    <span
                      style={{
                        fontSize: 9,
                        padding: '1px 6px',
                        borderRadius: 99,
                        background: 'var(--gold-soft)',
                        color: 'var(--gold)',
                        fontWeight: 600,
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      Terakhir
                    </span>
                  )}
                  <span>{category}</span>
                  {selected && <CornerDownLeft size={13} style={{ opacity: 0.7 }} />}
                </span>
              </button>
            )
          })}
          {!list.length && (
            <p
              style={{
                textAlign: 'center',
                color: 'var(--n-999)',
                fontSize: 'var(--fs-sm)',
                padding: '18px 0',
                margin: 0,
              }}
            >
              Menu "{q}" tidak ditemukan.
            </p>
          )}
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: 'var(--n-999)',
            padding: '10px 8px 0',
            borderTop: '1px solid var(--border-subtle)',
            marginTop: 8,
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <kbd>↑</kbd>
            <kbd>↓</kbd> Navigasi
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <kbd>Enter</kbd> Buka
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <kbd>Esc</kbd> Tutup
          </span>
        </div>
      </dialog>
    </>
  )
}
