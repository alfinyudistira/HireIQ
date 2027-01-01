export function diff(before, after) {
  const old = new Map(before.map(c => [c.id, c])), ids = new Set(after.map(c => c.id))
  return { upsert: after.filter(c => JSON.stringify(old.get(c.id)) !== JSON.stringify(c)), remove: before.filter(c => !ids.has(c.id)).map(c => c.id) }
}
