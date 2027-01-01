import { test, expect } from 'vitest'
import { clean, insights, toCSV, fromCSV } from '../src/enhance/pipeline.js'
test('validasi, insight, dan CSV bolak-balik', () => {
  expect(clean({ name: 'A', role: 'x', score: 3 })).toBe(null)
  const c = clean({ name: 'Ayu, "A"', role: 'Dev', score: 4, stage: 'Hired', source: 'Referral' })
  expect(insights([c])).toMatchObject({ hired: 1, conversion: 100, best: 'Referral' })
  expect(fromCSV(toCSV([c]))[0].name).toBe('Ayu, "A"')
})
