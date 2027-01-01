import React, { useEffect, useState } from 'react'
import { db, Account } from './cloud.jsx'
import { clean } from './pipeline.js'

export default function Jobs({ showToast }) {
  const [user, setUser] = useState(null), [jobs, setJobs] = useState(null), [apps, setApps] = useState([])
  const [title, setTitle] = useState(''), [description, setDescription] = useState(''), [busy, setBusy] = useState(false)
  const fail = () => showToast('Gagal menyimpan. Cek koneksi internet kamu.', '#E8835A')
  const load = async () => {
    const [j, a] = await Promise.all(['jobs', 'applications'].map(t => db.from(t).select('*').order('created_at', { ascending: false })))
    if (j.error || a.error) fail()
    setJobs(j.data || []); setApps(a.data || [])
  }
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => { if (user) load(); else setJobs(null) }, [user?.id])
  const run = async fn => { setBusy(true); try { const r = await fn(); if (r?.error) fail(); await load() } catch { fail() } setBusy(false) }
  const create = e => {
    e.preventDefault()
    if (title.trim().length < 2) return showToast('Judul minimal 2 huruf', '#E8835A')
    run(async () => { const r = await db.from('jobs').insert({ title: title.trim(), description }); if (!r.error) { setTitle(''); setDescription('') } return r })
  }
  const accept = (a, job) => run(async () => {
    const c = clean({ name: a.name, role: job.title, score: 0, source: 'Career Site' })
    const r = await db.from('candidates').upsert({ ...c, id: a.id })
    if (r.error) return r
    const del = await db.from('applications').delete().eq('id', a.id)
    if (!del.error) showToast('Masuk ke Talent Pipeline')
    return del
  })
  const copy = id => navigator.clipboard.writeText(`${location.origin}/?lowongan=${id}`).then(() => showToast('Link disalin'), fail)
  return (
    <div className="pl">
      <h2>Lowongan</h2>
      <Account cloud={{ user, saving: busy }} showToast={showToast} />
      {user && <>
        <form className="pl-row" onSubmit={create}>
          <input aria-label="Judul posisi" placeholder="Posisi, mis. Kasir" value={title} onChange={e => setTitle(e.target.value)} />
          <input aria-label="Deskripsi" placeholder="Deskripsi singkat" maxLength="3000" value={description} onChange={e => setDescription(e.target.value)} />
          <button disabled={busy}>+ Buat lowongan</button>
        </form>
        {!jobs ? <div className="pd-skel" role="status" aria-label="Memuat" /> : !jobs.length ? <p className="pl-empty">Belum ada lowongan.</p> : jobs.map(j => (
          <section className="pd-job" key={j.id}>
            <h3>{j.title} <small>{j.open ? 'Dibuka' : 'Ditutup'} · {apps.filter(a => a.job_id === j.id).length} lamaran</small></h3>
            <div className="pl-row">
              <button onClick={() => copy(j.id)}>🔗 Salin link</button>
              <button disabled={busy} onClick={() => run(() => db.from('jobs').update({ open: !j.open }).eq('id', j.id))}>{j.open ? 'Tutup' : 'Buka lagi'}</button>
            </div>
            {apps.filter(a => a.job_id === j.id).map(a => (
              <div className="pl-row" key={a.id}>
                <span>{a.name} · {a.email}</span>
                {a.cv_url.startsWith('https://') && <a href={a.cv_url} target="_blank" rel="noopener noreferrer">Lihat CV</a>}
                <button disabled={busy} onClick={() => accept(a, j)}>Terima ke Pipeline</button>
                <button disabled={busy} aria-label={`Hapus lamaran ${a.name}`} onClick={() => run(() => db.from('applications').delete().eq('id', a.id))}>✕</button>
              </div>))}
          </section>))}
      </>}
    </div>)
}
