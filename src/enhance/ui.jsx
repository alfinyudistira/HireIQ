import React, { useEffect, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useReducedMotion } from 'framer-motion'
import { validStats, toCSV } from './stats.js'
import './theme.css'

const TABS = [['jobs','📣','Lowongan'],['pipeline','🧲','Talent Pipeline'],['calculator','⚡','Fit Calculator'],['funnel','🔻','Hiring Funnel'],['salary','💴','Salary Bench'],['scorecard','📋','Scorecard'],['di','🌐','D&I Dashboard'],['onboarding','🗓','Onboarding'],['questions','💬','Question Bank'],['bi','📈','Executive BI']]

export function Sidebar({ active, setActive }) {
  const [min, setMin] = useState(() => window.innerWidth < 800)
  return (
    <nav className={'pd-side' + (min ? ' min' : '')} aria-label="Menu utama">
      <button onClick={() => setMin(!min)} aria-expanded={!min} aria-label="Ciutkan menu">☰</button>
      {TABS.map(([id, icon, label]) => (
        <button key={id} onClick={() => setActive(id)} aria-current={active === id ? 'page' : undefined} aria-label={label} title={label}>
          {active === id && <motion.i layoutId="pd-pill" />}
          <b>{icon}</b><span>{label}</span>
        </button>
      ))}
    </nav>
  )
}

export function Tilt({ children }) {
  const reduce = useReducedMotion()
  const x = useSpring(useMotionValue(0)), y = useSpring(useMotionValue(0))
  if (reduce) return children
  return (
    <div onPointerMove={e => { x.set((.5 - e.clientY / innerHeight) * 6); y.set((e.clientX / innerWidth - .5) * 6) }}>
      <motion.div style={{ rotateX: x, rotateY: y, transformPerspective: 1200 }}>{children}</motion.div>
    </div>
  )
}

export function useUndo(value, setValue) {
  const past = useRef([]), future = useRef([]), prev = useRef(value), skip = useRef(false)
  const [, tick] = useState(0)
  useEffect(() => {
    if (prev.current === value) return
    if (!skip.current) { past.current = [...past.current.slice(-29), prev.current]; future.current = [] }
    skip.current = false
    prev.current = value
    try { localStorage.setItem('pulse_stats', JSON.stringify(value)) } catch {}
    tick(n => n + 1)
  }, [value])
  const move = (from, to) => () => {
    if (!from.current.length) return
    to.current.push(value); skip.current = true; setValue(from.current.pop())
  }
  return { undo: move(past, future), redo: move(future, past), canUndo: !!past.current.length, canRedo: !!future.current.length }
}

function save(name, text) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([text])); a.download = name; a.click()
}

export function Tools({ stats, setStats, history, showToast }) {
  const [light, setLight] = useState(() => localStorage.getItem('pulse_theme') === 'light')
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    localStorage.setItem('pulse_theme', light ? 'light' : 'dark')
  }, [light])
  const load = async e => {
    try {
      const s = JSON.parse(await e.target.files[0].text())
      if (!validStats(s)) throw 0
      setStats(s); showToast('Data diimpor')
    } catch { showToast('File JSON tidak valid', '#E8835A') }
    e.target.value = ''
  }
  return (
    <div className="pd-tools" role="toolbar" aria-label="Alat">
      <button onClick={() => setLight(!light)} aria-pressed={light}>{light ? '🌙' : '☀️'} Tema</button>
      <button onClick={history.undo} disabled={!history.canUndo}>↶ Undo</button>
      <button onClick={history.redo} disabled={!history.canRedo}>↷ Redo</button>
      <button onClick={() => save('pulse.csv', toCSV(stats))}>CSV</button>
      <button onClick={() => save('pulse.json', JSON.stringify(stats))}>JSON</button>
      <label>Impor<input type="file" accept=".json" onChange={load} /></label>
    </div>
  )
}

export class Boundary extends React.Component {
  state = { error: false }
  static getDerivedStateFromError() { return { error: true } }
  render() {
    return this.state.error
      ? <div role="alert" style={{ color: '#F0EAE0', textAlign: 'center' }}>Halaman ini gagal dimuat. <button onClick={() => this.setState({ error: false })}>Coba lagi</button></div>
      : this.props.children
  }
}

export function Palette({ setActive }) {
  const ref = useRef(null)
  const [q, setQ] = useState('')
  const open = () => { setQ(''); if (!ref.current.open) ref.current.showModal() }
  useEffect(() => {
    const key = e => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); open() } }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])
  const found = TABS.filter(t => t[2].toLowerCase().includes(q.toLowerCase()))
  const go = id => { setActive(id); ref.current.close() }
  return (
    <>
      <button className="pd-fab" onClick={open}>⌘ Cari menu (Ctrl+K)</button>
      <dialog ref={ref} className="pd-pal" aria-label="Cari menu" onKeyDown={e => e.stopPropagation()}>
        <form onSubmit={e => { e.preventDefault(); if (found[0]) go(found[0][0]) }}>
          <input autoFocus aria-label="Cari menu" placeholder="Mau ke mana?" value={q} onChange={e => setQ(e.target.value)} />
        </form>
        {found.map(([id, icon, label]) => <button key={id} onClick={() => go(id)}>{icon} {label}</button>)}
        {!found.length && <p>Tidak ditemukan.</p>}
      </dialog>
    </>
  )
}
