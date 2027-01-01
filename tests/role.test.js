import { test, expect } from 'vitest'
import { build } from '../src/role.js'
test('bobot dinormalisasi dan baris kosong dibuang', () => {
  const r = build([{ label: 'A', weight: 30 }, { label: 'B', weight: 10 }, { label: '', weight: 5 }])
  expect(r.map(c => c.weight)).toEqual([.75, .25])
})
