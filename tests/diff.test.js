import { test, expect } from 'vitest'
import { diff } from '../src/enhance/diff.js'
test('hanya mengirim yang berubah', () => {
  const a = { id: '1', s: 'a' }, b = { id: '2', s: 'b' }
  expect(diff([a, b], [{ ...a, s: 'z' }])).toEqual({ upsert: [{ id: '1', s: 'z' }], remove: ['2'] })
})
