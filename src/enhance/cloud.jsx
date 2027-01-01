import React, { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { diff } from './diff.js'

const url = import.meta.env?.VITE_SUPABASE_URL, key = import.meta.env?.VITE_SUPABASE_ANON_KEY
export const db = url && key ? createClient(url, key) : null

export function useCloud(list, replace, showToast) {
  const [user, setUser] = useState(null), [loading, setLoading] = useState(false), [saving, setSaving] = useState(0)
  const synced = useRef(null), queue = useRef(Promise.resolve()), pending = useRef(0)
  const fail = m => showToast(m, '#E8835A')
  const pull = async () => {
    const { data, error } = await db.from('candidates').select('*').order('since', { ascending: false })
    if (error) return fail('Gagal memuat data cloud')
    const rows = data.map(r => ({ ...r, score: Number(r.score), since: Number(r.since) }))
    synced.current = rows; replace(rows)
  }
  useEffect(() => {
    if (!db) return
    const { data } = db.auth.onAuthStateChange((_, s) => setUser(s?.user ?? null))
    return () => data.subscription.unsubscribe()
  }, [])
  useEffect(() => {
    if (!user) { if (synced.current) { synced.current = null; replace(null) } return }
    setLoading(true); pull().finally(() => setLoading(false))
    const refresh = () => { if (!pending.current) pull() }
    addEventListener('focus', refresh)
    return () => removeEventListener('focus', refresh)
  }, [user?.id])
  useEffect(() => {
    if (!synced.current) return
    const { upsert, remove } = diff(synced.current, list)
    if (!upsert.length && !remove.length) return
    synced.current = list
    pending.current++; setSaving(pending.current)
    queue.current = queue.current.then(async () => {
      const a = upsert.length ? await db.from('candidates').upsert(upsert) : {}
      const b = remove.length ? await db.from('candidates').delete().in('id', remove) : {}
      if (a.error || b.error) { fail('Ditolak server, perubahan dibatalkan'); await pull() }
    }).catch(() => fail('Koneksi gagal, muat ulang halaman')).finally(() => setSaving(--pending.current))
  }, [list])
  return { user, loading, saving }
}

export function Account({ cloud, showToast }) {
  const [email, setEmail] = useState(''), [password, setPassword] = useState(''), [busy, setBusy] = useState(false)
  if (!db) return <p><small>Mode lokal: database belum dikonfigurasi.</small></p>
  if (cloud.user) return (
    <div className="pl-row"><small role="status">☁️ {cloud.user.email} · {cloud.saving ? 'Menyimpan…' : 'Tersimpan'}</small>
      <button onClick={() => db.auth.signOut()}>Keluar</button></div>)
  const run = async signUp => {
    if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 8) return showToast('Email valid dan sandi minimal 8 karakter', '#E8835A')
    setBusy(true)
    const { error } = await (signUp ? db.auth.signUp({ email, password, options: { emailRedirectTo: location.origin } }) : db.auth.signInWithPassword({ email, password }))
    setBusy(false)
    showToast(error ? error.message : signUp ? 'Cek email untuk konfirmasi' : 'Berhasil masuk', error ? '#E8835A' : undefined)
  }
  return (
    <form className="pl-row" onSubmit={e => { e.preventDefault(); run(false) }}>
      <input type="email" autoComplete="email" aria-label="Email" placeholder="Email tim" value={email} onChange={e => setEmail(e.target.value)} />
      <input type="password" autoComplete="current-password" aria-label="Kata sandi" placeholder="Kata sandi" value={password} onChange={e => setPassword(e.target.value)} />
      <button disabled={busy}>Masuk</button><button type="button" disabled={busy} onClick={() => run(true)}>Daftar</button>
    </form>)
}
