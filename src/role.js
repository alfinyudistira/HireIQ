import { COMPETENCIES, SALARY_DATA } from './data.js'

const DEFAULT = COMPETENCIES.map(c => ({ ...c }))
const KEY = 'hireiq_role'
const COLORS = ['#C8A97E', '#E8835A', '#7EB5A6', '#9B8EC4', '#6BAED6', '#74C476', '#F4A460', '#D98CB3']
export const TEMPLATES = {
  'Digital Marketing': null,
  'Software Developer': ['Problem Solving*', 'Coding & Code Quality*', 'System Design', 'Testing & Debugging', 'Collaboration'],
  'Sales': ['Prospecting*', 'Negotiation & Closing*', 'Product Knowledge', 'CRM Discipline', 'Communication'],
  'Perawat / Tenaga Kesehatan': ['Keterampilan Klinis*', 'Keselamatan Pasien*', 'Komunikasi Empatik', 'Dokumentasi', 'Kerja Tim'],
  'Guru / Pengajar': ['Penguasaan Materi*', 'Manajemen Kelas*', 'Metode Mengajar', 'Evaluasi Belajar', 'Komunikasi'],
  'Umum (posisi apa saja)': ['Keahlian Teknis*', 'Pemecahan Masalah*', 'Komunikasi', 'Kerja Tim', 'Inisiatif'],
}

export function build(items) {
  const list = items.map(i => ({ label: String(i.label).trim(), weight: Number(i.weight), critical: !!i.critical })).filter(i => i.label && i.weight > 0)
  const sum = list.reduce((a, i) => a + i.weight, 0)
  return list.map((i, n) => ({ ...i, id: `c${n}`, short: i.label.slice(0, 16), weight: i.weight / sum, color: COLORS[n % COLORS.length], icon: '🎯' }))
}
export const fromTemplate = name => TEMPLATES[name]
  ? TEMPLATES[name].map(t => ({ label: t.replace('*', ''), critical: t.endsWith('*'), weight: t.endsWith('*') ? 25 : 15 }))
  : DEFAULT.map(c => ({ label: c.label, critical: c.critical, weight: Math.round(c.weight * 100) }))

let current = { name: 'Digital Marketing', template: 'Digital Marketing', items: null }
export const getRole = () => current
export const roleName = () => current.name
export const isDefault = () => !current.items

export function applyRole(role) {
  const next = role.items ? build(role.items) : DEFAULT.map(c => ({ ...c }))
  if (!next.length || !String(role.name).trim()) return false
  current = role
  COMPETENCIES.splice(0, COMPETENCIES.length, ...next)
  try { localStorage.setItem(KEY, JSON.stringify(role)) } catch {}
  return true
}
try { const saved = JSON.parse(localStorage.getItem(KEY)); if (saved) applyRole(saved) } catch {}

export function genericQuestions() {
  const ask = [
    ['Round 1', l => `Ceritakan pengalaman Anda yang paling relevan dengan ${l}.`],
    ['Round 2', l => `Berikan contoh masalah sulit terkait ${l}. Apa tindakan dan hasilnya?`],
    ['Round 3', l => `Bagaimana Anda meningkatkan ${l} dalam 90 hari pertama sebagai ${current.name}?`],
  ]
  return ask.flatMap(([round, f], r) => COMPETENCIES.map((c, i) => ({
    id: r * COMPETENCIES.length + i + 1, round, comp: c.id, text: f(c.label), intent: `Menilai ${c.label} lewat contoh nyata.` })))
}

const SALARY_DEFAULT = JSON.parse(JSON.stringify({ idr: SALARY_DATA.idr, offer: SALARY_DATA.pulse.idr }))
export const salaryOf = role => role.salary || SALARY_DEFAULT
export function applySalary(role) {
  const s = salaryOf(role)
  SALARY_DATA.idr = s.idr; SALARY_DATA.pulse.idr = s.offer
}
applySalary(current)

export function genericTasks() {
  const plan = [
    ['Week 1 (Days 1-5)', ['Siapkan akun, alat, dan akses kerja', 'Perkenalan dengan tim dan atasan', `Pelajari SOP posisi ${current.name}`]],
    ['Days 6-30 (Learning)', [...COMPETENCIES.slice(0, 3).map(c => `Pelatihan dan pendampingan: ${c.label}`), 'Review 30 hari']],
    ['Days 61-90 (Impact)', ['Kerjakan tugas utama secara mandiri', 'Usulkan satu perbaikan proses', 'Review 90 hari']],
  ]
  return plan.flatMap(([phase, list], p) => list.map((task, i) => ({ id: `g${p}_${i}`, phase, task, owner: i ? 'Karyawan' : 'HR', deliverable: 'Dikonfirmasi atasan', color: ['#6BAED6', '#C8A97E', '#74C476'][p] })))
}
