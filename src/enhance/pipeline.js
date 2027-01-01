export const STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected']
export const SOURCES = ['LinkedIn', 'Referral', 'Job Board', 'Career Site', 'Lainnya']

export function clean(c, i = 0) {
  const name = String(c?.name ?? '').trim(), role = String(c?.role ?? '').trim()
  const score = c?.score === '' || c?.score == null ? NaN : Number(c.score)
  if (name.length < 2 || !role || !(score >= 0 && score <= 5)) return null
  return { id: `${Date.now()}-${i}-${Math.random().toString(36).slice(2, 7)}`, name, role, score,
    source: SOURCES.includes(c.source) ? c.source : 'Lainnya',
    stage: STAGES.includes(c.stage) ? c.stage : 'Applied',
    since: Number(c.since) > 0 ? Number(c.since) : Date.now() }
}

export const daysIn = (c, now = Date.now()) => Math.floor((now - c.since) / 864e5)
export const isStale = (c, now) => !['Hired', 'Rejected'].includes(c.stage) && daysIn(c, now) >= 7

export function insights(list, now = Date.now()) {
  const hired = list.filter(c => c.stage === 'Hired')
  const rank = SOURCES.map(s => {
    const all = list.filter(c => c.source === s)
    return { s, n: all.length, rate: all.length ? all.filter(c => c.stage === 'Hired').length / all.length : 0 }
  }).filter(x => x.n && x.rate).sort((a, b) => b.rate - a.rate)
  return { total: list.length, hired: hired.length, stale: list.filter(c => isStale(c, now)).length,
    conversion: list.length ? Math.round(hired.length / list.length * 100) : 0,
    best: rank[0]?.s ?? '—' }
}

const cell = v => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`
const COLS = ['name', 'role', 'score', 'source', 'stage', 'since']
export const toCSV = list => [COLS.join(','), ...list.map(c => COLS.map(k => cell(c[k])).join(','))].join('\n')

export function fromCSV(text) {
  const rows = [[]]; let v = '', q = false
  const s = text.replace(/^\ufeff/, '').replace(/\r/g, '')
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]
    if (q) { if (ch !== '"') v += ch; else if (s[i + 1] === '"') { v += '"'; i++ } else q = false }
    else if (ch === '"') q = true
    else if (ch === ',' || ch === '\n') { rows.at(-1).push(v); v = ''; if (ch === '\n') rows.push([]) }
    else v += ch
  }
  rows.at(-1).push(v)
  const [head, ...body] = rows
  return body.map(r => Object.fromEntries(head.map((h, i) => [h.trim().toLowerCase(), r[i]])))
}
