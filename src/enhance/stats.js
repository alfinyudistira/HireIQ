export function validStats(s) {
  return !!s && Array.isArray(s.scores) && s.scores.every(n => Number.isFinite(n) && n >= 0 && n <= 5)
    && [s.total, s.strongHires, Number(s.avgScore)].every(n => Number.isFinite(n) && n >= 0)
}
export const toCSV = s => 'no,score\n' + s.scores.map((v, i) => `${i + 1},${v}`).join('\n')
