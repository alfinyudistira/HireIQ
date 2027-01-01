import { test, expect } from 'vitest'
import { clean, insights, toCSV, fromCSV } from '../src/enhance/pipeline.js'
test('validasi, insight, dan CSV bolak-balik', () => {
  expect(clean({ name: 'A', role: 'x', score: 3 })).toBe(null)
  const c = clean({ name: 'Ayu, "A"', role: 'Dev', score: 4, stage: 'Hired', source: 'Referral' })
  expect(insights([c])).toMatchObject({ hired: 1, conversion: 100, best: 'Referral' })
  expect(fromCSV(toCSV([c]))[0].name).toBe('Ayu, "A"')
})

import { analytics } from '../src/enhance/pipeline.js'
test('corong dihitung kumulatif tanpa Rejected', () => {
  const list = ['Applied', 'Hired', 'Rejected'].map((stage, i) => ({ id: i, stage, source: 'Referral', score: 3, since: Date.now() }))
  const r = analytics(list)
  expect(r.funnel.map(f => f.reached)).toEqual([2, 1, 1, 1, 1])
  expect(r.rejected).toBe(1)
})
