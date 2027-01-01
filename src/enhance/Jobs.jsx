import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react'
import {
  Briefcase, Plus, Link2, Check, ExternalLink,
  UserPlus, Trash2, Users, Power, Search, Pencil,
  Copy, Clock, X, AlertTriangle, Eye, Archive,
} from 'lucide-react'
import { db, Account } from './cloud.jsx'
import { clean } from './pipeline.js'

const TEMPLATES = [
  { title: 'Frontend Developer', description: 'Membangun UI modern dengan React. Pengalaman 2+ tahun.' },
  { title: 'Product Designer', description: 'Design system, prototyping, user research.' },
  { title: 'Data Analyst', description: 'SQL, dashboard, dan insight untuk keputusan bisnis.' },
  { title: 'Customer Support', description: 'Responsif via chat & email. Empati tinggi.' },
  { title: 'Kasir', description: 'Pelayanan transaksi harian dan customer service.' },
]

const relativeTime = dateStr => {
  if (!dateStr) return ''
  const diff = Date.now() - new Date(dateStr).getTime()
  const m = Math.floor(diff / 60000)
  if (m < 1) return 'baru saja'
  if (m < 60) return `${m}m lalu`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}j lalu`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}h lalu`
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })
}

export default function Jobs({ showToast }) {
  const [user, setUser] = useState(null)
  const [jobs, setJobs] = useState(null)
  const [apps, setApps] = useState([])
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [copiedId, setCopiedId] = useState(null)
  const [appQuery, setAppQuery] = useState('')
  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [confirmCloseId, setConfirmCloseId] = useState(null)
  const [selectedApps, setSelectedApps] = useState(() => new Set())

  const copyTimer = useRef(null)
  const confirmTimer = useRef(null)

  const fail = () => showToast('Gagal menyimpan. Cek koneksi internet kamu.', '#E8835A')

  const load = async () => {
    if (!db) return
    const [j, a] = await Promise.all(
      ['jobs', 'applications'].map(t =>
        db.from(t).select('*').order('created_at', { ascending: false })
      )
    )
    if (j.error || a.error) fail()
    setJobs(j.data || [])
    setApps(a.data || [])
  }

  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (user) load()
    else {
      setJobs(null)
      setApps([])
    }
  }, [user?.id])

  useEffect(
    () => () => {
      if (copyTimer.current) clearTimeout(copyTimer.current)
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
    },
    []
  )

  const run = async fn => {
    if (!db) return
    setBusy(true)
    try {
      const r = await fn()
      if (r?.error) fail()
      await load()
    } catch {
      fail()
    }
    setBusy(false)
  }

  const create = e => {
    e.preventDefault()
    if (title.trim().length < 2) {
      return showToast('Judul minimal 2 huruf', '#E8835A')
    }
    run(async () => {
      const r = await db.from('jobs').insert({ title: title.trim(), description })
      if (!r.error) {
        setTitle('')
        setDescription('')
        showToast('Lowongan berhasil dibuat')
      }
      return r
    })
  }

  const applyTemplate = tpl => {
    setTitle(tpl.title)
    setDescription(tpl.description)
  }

  const duplicateJob = j =>
    run(async () => {
      const r = await db.from('jobs').insert({
        title: `${j.title} (copy)`,
        description: j.description || '',
      })
      if (!r.error) showToast('Lowongan diduplikasi')
      return r
    })

  const startEdit = j => {
    setEditingId(j.id)
    setEditTitle(j.title)
    setEditDescription(j.description || '')
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditTitle('')
    setEditDescription('')
  }

  const saveEdit = j =>
    run(async () => {
      const r = await db
        .from('jobs')
        .update({ title: editTitle.trim(), description: editDescription })
        .eq('id', j.id)
      if (!r.error) {
        showToast('Lowongan diperbarui')
        cancelEdit()
      }
      return r
    })

  const toggleOpen = j => {
    if (j.open) {
      // Confirm before closing
      if (confirmCloseId !== j.id) {
        setConfirmCloseId(j.id)
        if (confirmTimer.current) clearTimeout(confirmTimer.current)
        confirmTimer.current = setTimeout(() => setConfirmCloseId(null), 3500)
        return
      }
      if (confirmTimer.current) clearTimeout(confirmTimer.current)
      setConfirmCloseId(null)
    }
    run(() => db.from('jobs').update({ open: !j.open }).eq('id', j.id))
  }

  const deleteJob = j => {
    if (
      !window.confirm(
        `Hapus lowongan "${j.title}"? ${apps.filter(a => a.job_id === j.id).length} lamaran akan ikut terhapus.`
      )
    )
      return
    run(async () => {
      // Delete applications first, then job
      await db.from('applications').delete().eq('job_id', j.id)
      return db.from('jobs').delete().eq('id', j.id)
    })
  }

  const accept = (a, job) =>
    run(async () => {
      const c = clean({ name: a.name, role: job.title, score: 0, source: 'Career Site' })
      const r = await db.from('candidates').upsert({ ...c, id: a.id })
      if (r.error) return r
      const del = await db.from('applications').delete().eq('id', a.id)
      if (!del.error) showToast('Masuk ke Talent Pipeline')
      return del
    })

  const bulkAccept = async job => {
  const ids = [...selectedApps].filter(id =>
    apps.some(a => a.id === id && a.job_id === job.id)
  )
  if (!ids.length) return
  run(async () => {
    const toAccept = apps.filter(a => ids.includes(a.id))
    const succeeded = []
    for (const a of toAccept) {
      const c = clean({ name: a.name, role: job.title, score: 0, source: 'Career Site' })
      const up = await db.from('candidates').upsert({ ...c, id: a.id })
      if (!up.error) succeeded.push(a.id)
    }
    if (!succeeded.length) return { error: true }
    const r = await db.from('applications').delete().in('id', succeeded)
    if (!r.error) {
      const failed = ids.length - succeeded.length
      showToast(
        `${succeeded.length} lamaran diterima ke Pipeline${failed ? ` (${failed} gagal)` : ''}`
      )
      setSelectedApps(new Set())
    }
    return r
  })
}


  const copy = id => {
    navigator.clipboard
      .writeText(`${location.origin}/?lowongan=${id}`)
      .then(() => {
        setCopiedId(id)
        if (copyTimer.current) clearTimeout(copyTimer.current)
        copyTimer.current = setTimeout(() => setCopiedId(prev => (prev === id ? null : prev)), 2000)
        showToast('Link lamaran disalin')
      }, fail)
  }

  const openPreview = id => {
    window.open(`${location.origin}/?lowongan=${id}`, '_blank', 'noopener,noreferrer')
  }

  const toggleAppSelect = id =>
    setSelectedApps(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const openCount = jobs ? jobs.filter(j => j.open).length : 0
  const iconBtn = { display: 'inline-flex', alignItems: 'center', gap: 6 }

  /* Filter applicants globally */
  const filteredApps = useMemo(() => {
    const q = appQuery.trim().toLowerCase()
    if (!q) return apps
    return apps.filter(a =>
      `${a.name} ${a.email || ''}`.toLowerCase().includes(q)
    )
  }, [apps, appQuery])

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
          <h2 style={{ marginBottom: 4 }}>Lowongan</h2>
          <small style={{ color: 'var(--n-999)' }}>
            Buat tautan karir publik dan terima pelamar langsung ke Talent Pipeline.
          </small>
        </div>
        {jobs && (
          <span className="pd-badge" data-tone={openCount > 0 ? 'success' : undefined}>
            {openCount} dibuka · {apps.length} lamaran
          </span>
        )}
      </div>

      <Account cloud={{ user, saving: busy }} showToast={showToast} />

      {user && (
        <>
          {/* Create Job Card */}
          <form
            className="pd-card"
            onSubmit={create}
            style={{
              marginBottom: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <input
                aria-label="Judul posisi"
                placeholder="Judul posisi (mis. Product Designer)"
                value={title}
                onChange={e => setTitle(e.target.value)}
                style={{ flex: '1 1 200px' }}
              />
              <input
                aria-label="Deskripsi"
                placeholder="Deskripsi singkat posisi"
                maxLength={3000}
                value={description}
                onChange={e => setDescription(e.target.value)}
                style={{ flex: '2 1 260px' }}
              />
              <button
                type="submit"
                disabled={busy}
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
                <span>Buat lowongan</span>
              </button>
            </div>

            {/* Templates row */}
            {!title && (
              <div
                style={{
                  display: 'flex',
                  gap: 6,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <small style={{ color: 'var(--n-999)' }}>Template cepat:</small>
                {TEMPLATES.map(tpl => (
                  <button
                    key={tpl.title}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    style={{
                      ...iconBtn,
                      padding: '4px 10px',
                      fontSize: 'var(--fs-xs)',
                    }}
                  >
                    {tpl.title}
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Global applicant search */}
          {apps.length > 0 && (
            <div
              style={{
                position: 'relative',
                maxWidth: 320,
                marginBottom: 12,
              }}
            >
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
                type="search"
                aria-label="Cari pelamar"
                placeholder="Cari nama atau email..."
                value={appQuery}
                onChange={e => setAppQuery(e.target.value)}
                style={{ width: '100%', paddingLeft: 32 }}
              />
            </div>
          )}

          {/* Job List */}
          {!jobs ? (
            <div className="pd-skel" role="status" aria-label="Memuat" />
          ) : !jobs.length ? (
            <div className="pd-empty">
              <Briefcase size={30} strokeWidth={1.6} style={{ color: 'var(--gold)' }} />
              <strong style={{ color: 'var(--n-f0eae0)' }}>
                Belum ada lowongan aktif
              </strong>
              <span>
                Buat lowongan pertama kamu untuk mulai menerima lamaran online.
              </span>
            </div>
          ) : (
            jobs.map(j => {
              const jobApps = filteredApps.filter(a => a.job_id === j.id)
              const allJobApps = apps.filter(a => a.job_id === j.id)
              const isCopied = copiedId === j.id
              const isEditing = editingId === j.id
              const isConfirmClose = confirmCloseId === j.id
              const selectedInJob = allJobApps.filter(a =>
                selectedApps.has(a.id)
              ).length

              return (
                <section className="pd-job" key={j.id}>
                  {isEditing ? (
                    /* ─── EDIT MODE ─── */
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <input
                        aria-label="Judul posisi"
                        value={editTitle}
                        onChange={e => setEditTitle(e.target.value)}
                        placeholder="Judul posisi"
                      />
                      <textarea
                        aria-label="Deskripsi"
                        value={editDescription}
                        onChange={e => setEditDescription(e.target.value)}
                        placeholder="Deskripsi"
                        rows={3}
                        maxLength={3000}
                        style={{ resize: 'vertical' }}
                      />
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => saveEdit(j)}
                          style={{
                            ...iconBtn,
                            background: 'var(--gold-soft)',
                            borderColor: 'var(--gold-border)',
                            color: 'var(--gold)',
                            fontWeight: 600,
                          }}
                        >
                          <Check size={14} />
                          <span>Simpan</span>
                        </button>
                        <button type="button" style={iconBtn} onClick={cancelEdit}>
                          <X size={14} />
                          <span>Batal</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* ─── VIEW MODE ─── */
                    <>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-start',
                          flexWrap: 'wrap',
                          gap: 12,
                          marginBottom: j.description ? 8 : 12,
                        }}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 10,
                              flexWrap: 'wrap',
                            }}
                          >
                            <h3
                              style={{
                                margin: 0,
                                fontSize: '1.05rem',
                                fontWeight: 600,
                              }}
                            >
                              {j.title}
                            </h3>
                            <span
                              className="pd-badge"
                              data-tone={j.open ? 'success' : undefined}
                            >
                              {j.open ? 'Dibuka' : 'Ditutup'}
                            </span>
                            <span
                              className="pd-badge"
                              data-dot="false"
                              data-tone={allJobApps.length ? 'gold' : undefined}
                            >
                              <Users size={11} /> {allJobApps.length} lamaran
                            </span>
                            {j.created_at && (
                              <small style={{ color: 'var(--n-999)', fontSize: 'var(--fs-xs)' }}>
                                <Clock size={10} style={{ verticalAlign: 'middle' }} />{' '}
                                {relativeTime(j.created_at)}
                              </small>
                            )}
                          </div>
                          {j.description && (
                            <p
                              style={{
                                margin: '6px 0 12px',
                                color: 'var(--n-aaa)',
                                fontSize: 'var(--fs-sm)',
                              }}
                            >
                              {j.description}
                            </p>
                          )}
                        </div>

                        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            style={iconBtn}
                            onClick={() => copy(j.id)}
                            title="Salin link lamaran"
                          >
                            {isCopied ? (
                              <Check size={14} color="var(--ok-fg)" />
                            ) : (
                              <Link2 size={14} />
                            )}
                            <span>{isCopied ? 'Tersalin' : 'Salin link'}</span>
                          </button>
                          <button
                            type="button"
                            style={iconBtn}
                            onClick={() => openPreview(j.id)}
                            title="Buka halaman lamaran (tab baru)"
                          >
                            <Eye size={14} />
                            <span>Preview</span>
                          </button>
                          <button
                            type="button"
                            style={iconBtn}
                            onClick={() => startEdit(j)}
                            title="Edit lowongan"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            style={iconBtn}
                            onClick={() => duplicateJob(j)}
                            disabled={busy}
                            title="Duplikasi lowongan"
                          >
                            <Copy size={14} />
                          </button>
                          <button
                            type="button"
                            style={{
                              ...iconBtn,
                              borderColor: isConfirmClose
                                ? 'var(--err-bd)'
                                : undefined,
                              color: isConfirmClose
                                ? 'var(--err-fg)'
                                : undefined,
                            }}
                            disabled={busy}
                            onClick={() => toggleOpen(j)}
                            title={j.open ? 'Tutup lowongan' : 'Buka lagi'}
                          >
                            {isConfirmClose ? (
                              <AlertTriangle size={14} />
                            ) : (
                              <Power size={14} />
                            )}
                            <span>
                              {isConfirmClose
                                ? 'Klik lagi'
                                : j.open
                                  ? 'Tutup'
                                  : 'Buka lagi'}
                            </span>
                          </button>
                          <button
                            type="button"
                            style={{
                              ...iconBtn,
                              borderColor: 'var(--err-bd)',
                              color: 'var(--err-fg)',
                            }}
                            disabled={busy}
                            onClick={() => deleteJob(j)}
                            title="Hapus lowongan"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {/* Bulk accept bar when selected */}
                      {selectedInJob > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            gap: 10,
                            alignItems: 'center',
                            padding: '8px 12px',
                            marginBottom: 10,
                            borderRadius: 10,
                            border: '1px solid var(--gold-border)',
                            background: 'var(--gold-soft)',
                          }}
                        >
                          <strong
                            style={{
                              color: 'var(--gold)',
                              fontSize: 'var(--fs-sm)',
                            }}
                          >
                            {selectedInJob} dipilih
                          </strong>
                          <div style={{ flex: 1 }} />
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => bulkAccept(j)}
                            style={{
                              ...iconBtn,
                              background: 'var(--gold)',
                              color: '#141210',
                              border: 0,
                              fontWeight: 600,
                            }}
                          >
                            <UserPlus size={14} />
                            <span>Terima semua ke Pipeline</span>
                          </button>
                          <button
                            type="button"
                            style={iconBtn}
                            onClick={() => setSelectedApps(new Set())}
                          >
                            <X size={14} />
                            <span>Batal</span>
                          </button>
                        </div>
                      )}

                      {/* Applicants */}
                      {jobApps.length > 0 && (
                        <div
                          style={{
                            borderTop: '1px solid var(--border-subtle)',
                            paddingTop: 12,
                            display: 'grid',
                            gap: 8,
                          }}
                        >
                          {jobApps.map(a => {
                            const isSel = selectedApps.has(a.id)
                            return (
                              <div
                                key={a.id}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  flexWrap: 'wrap',
                                  gap: 10,
                                  padding: '10px 12px',
                                  borderRadius: 12,
                                  background: isSel
                                    ? 'var(--gold-soft)'
                                    : 'var(--surface-glass)',
                                  border: isSel
                                    ? '1px solid var(--gold-border)'
                                    : '1px solid var(--border-subtle)',
                                }}
                              >
                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 10,
                                    minWidth: 0,
                                    flex: 1,
                                  }}
                                >
                                  <input
                                    type="checkbox"
                                    aria-label={`Pilih ${a.name}`}
                                    checked={isSel}
                                    onChange={() => toggleAppSelect(a.id)}
                                    style={{ flexShrink: 0 }}
                                  />
                                  <div
                                    aria-hidden="true"
                                    style={{
                                      width: 32,
                                      height: 32,
                                      borderRadius: 99,
                                      background: 'var(--gold-soft)',
                                      border: '1px solid var(--gold-border)',
                                      color: 'var(--gold)',
                                      display: 'grid',
                                      placeItems: 'center',
                                      fontWeight: 700,
                                      fontSize: '0.8rem',
                                      flexShrink: 0,
                                    }}
                                  >
                                    {(a.name || '?').charAt(0).toUpperCase()}
                                  </div>
                                  <div style={{ minWidth: 0 }}>
                                    <div
                                      style={{
                                        fontWeight: 600,
                                        fontSize: 'var(--fs-sm)',
                                      }}
                                    >
                                      {a.name}
                                    </div>
                                    <div
                                      style={{
                                        color: 'var(--n-999)',
                                        fontSize: 'var(--fs-xs)',
                                      }}
                                    >
                                      {a.email}
                                      {a.created_at && (
                                        <>
                                          {' '}
                                          · {relativeTime(a.created_at)}
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                <div
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 8,
                                    flexWrap: 'wrap',
                                  }}
                                >
                                  {a.cv_url?.startsWith('https://') && (
                                    <a
                                      href={a.cv_url}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      style={{
                                        ...iconBtn,
                                        fontSize: 'var(--fs-xs)',
                                        padding: '6px 10px',
                                      }}
                                    >
                                      <ExternalLink size={13} />
                                      <span>Lihat CV</span>
                                    </a>
                                  )}
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => accept(a, j)}
                                    style={{
                                      ...iconBtn,
                                      borderColor: 'var(--gold-border)',
                                      background: 'var(--gold-soft)',
                                      color: 'var(--gold)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    <UserPlus size={14} />
                                    <span>Terima ke Pipeline</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={busy}
                                    aria-label={`Hapus lamaran ${a.name}`}
                                    title={`Hapus lamaran ${a.name}`}
                                    onClick={() =>
                                      run(() =>
                                        db.from('applications').delete().eq('id', a.id)
                                      )
                                    }
                                    style={{
                                      padding: '7px 9px',
                                      color: 'var(--n-999)',
                                    }}
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </>
                  )}
                </section>
              )
            })
          )}
        </>
      )}
    </div>
  )
}
