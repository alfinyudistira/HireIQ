import { db } from './cloud.jsx'

export async function aiFetch(url, options = {}) {
  const token = db ? (await db.auth.getSession()).data.session?.access_token : null
  return fetch(url, { ...options, headers: { ...options.headers, ...(token && { Authorization: `Bearer ${token}` }) } })
}
