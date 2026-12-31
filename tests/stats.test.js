import { test, expect } from 'vitest'
import { validStats, toCSV } from '../src/enhance/stats.js'
test('validasi dan CSV', () => {
  expect(validStats({ total: 1, strongHires: 1, avgScore: '4.5', scores: [4.5] })).toBe(true)
  expect(validStats({ scores: ['x'] })).toBe(false)
  expect(toCSV({ scores: [3] })).toBe('no,score\n1,3')
})
