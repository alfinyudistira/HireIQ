import React, { useEffect, useRef, useState } from 'react'
import { db } from './cloud.jsx'
import './theme.css'

const SITE = import.meta.env?.VITE_TURNSTILE_SITE_KEY

export default function Apply({ jobId }) {
  const [job, setJob] = useState(), [state, setState] = useState(''), [error, setError] = useState('')
  const [f, setF] = useState({ name: '', email: '', cv_url: '', consent: false })
  useEffect(() => {
    if (!db) return setJob(null)
    db.from('jobs').select('title,description').eq('id', jobId).eq('open', true).maybeSingle().then(r => setJob(r.data), () => setJob(null))
  }, [jobId])
  const box = useRef(null), widget = useRef(null), token = useRef('')
  useEffect(() => {
    if (!SITE || !job || state === 'done') return
    const draw = () => { if (box.current && widget.current === null) widget.current = window.turnstile.render(box.current, { sitekey: SITE, callback: t => { token.current = t }, 'expired-callback': () => { token.current = '' } }) }
    if (window.turnstile) return draw()
    const s = document.createElement('script')
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.onload = draw
    s.onerror = () => setError('CAPTCHA gagal dimuat, muat ulang halaman.')
    document.head.append(s)
  }, [job, state === 'done'])
  const submit = async row => {
    if (!SITE) return (await db.from('applications').insert(row)).error
    const r = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...row, token: token.current }) })
    if (r.ok) return null
    token.current = ''; window.turnstile?.reset(widget.current)
    return { message: (await r.json().catch(() => ({}))).error }
  }
  const send = async e => {
    e.preventDefault()
    if (f.name.trim().length < 2 || !/^\S+@\S+\.\S+$/.test(f.email) || !f.cv_url.startsWith('https://') || !f.consent)
      return setError('Lengkapi nama, email, link CV (https://), dan centang persetujuan.')
    if (SITE && !token.current) return setError('Selesaikan verifikasi CAPTCHA dulu.')
    setError(''); setState('send')
    const error = await submit({ ...f, name: f.name.trim(), email: f.email.trim().toLowerCase(), job_id: jobId }).catch(() => ({}))
    setState(error ? '' : 'done')
    if (error) setError(error.code === '23505' ? 'Email ini sudah melamar posisi ini.' : error.message || 'Gagal mengirim, coba lagi.')
  }
  const input = (k, label, type = 'text') => <label>{label}<input type={type} required value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })} /></label>
  return (
    <main className="pl pd-apply">
      {job === undefined ? <div className="pd-skel" role="status" aria-label="Memuat" /> :
        !job ? <p role="alert">Lowongan tidak ditemukan atau sudah ditutup.</p> :
        state === 'done' ? <p role="status">✅ Lamaran untuk {job.title} sudah terkirim. Terima kasih!</p> :
        <form onSubmit={send} noValidate>
          <small>HireIQ · Lowongan</small><h1>{job.title}</h1><p style={{ whiteSpace: 'pre-wrap' }}>{job.description}</p>
          {input('name', 'Nama lengkap')}{input('email', 'Email', 'email')}{input('cv_url', 'Link CV (Google Drive, LinkedIn, dll.)', 'url')}
          <label className="pd-check"><input type="checkbox" checked={f.consent} onChange={e => setF({ ...f, consent: e.target.checked })} /> Saya setuju data ini dipakai untuk proses rekrutmen.</label>
          <details><summary>Bagaimana data saya dipakai?</summary><p>Nama, email, dan link CV hanya dilihat tim rekrutmen untuk memproses lamaran ini. Layanan disimpan di Supabase dan verifikasi anti-bot memakai Cloudflare. Kamu bisa meminta datamu dihapus dengan menghubungi perekrut.</p></details>
          <div ref={box} />
          {error && <p role="alert">{error}</p>}
          <button disabled={state === 'send'}>{state === 'send' ? 'Mengirim…' : 'Kirim lamaran'}</button>
        </form>}
    </main>)
}
