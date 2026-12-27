// Збирач подій для тесту. Одна функція на Bun, дані лежать у файлі SQLite на диску /data.
//
//   POST /e     події від людей, які проходять тест. Приймає лише з адрес, перелічених у SITES
//   GET  /r     усе для сторінки результатів, лише з ключем RESULTS_KEY у заголовку x-key
//   POST /hide  не рахувати людину або повернути її назад
//   POST /wipe  стерти назавжди тих, кого не рахуємо
//
// Адреси людей (IP) ніде не зберігаються, вони лише стримують забагато запитів за хвилину.

import { Database } from 'bun:sqlite'
import { timingSafeEqual } from 'node:crypto'
import { mkdirSync } from 'node:fs'

const env = Bun.env
const KEY = env.RESULTS_KEY || ''
const SITES = (env.SITES || 'https://dansergiienko.github.io').split(',')
const DIR = env.DATA_DIR || '/data'
mkdirSync(DIR, { recursive: true })
const db = new Database(`${DIR}/test.db`, { create: true })
db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA secure_delete = ON')
db.exec(`
  CREATE TABLE IF NOT EXISTS people (sid TEXT PRIMARY KEY, since INTEGER, seen INTEGER, info TEXT, hidden INTEGER DEFAULT 0);
  CREATE TABLE IF NOT EXISTS events (row INTEGER PRIMARY KEY AUTOINCREMENT, sid TEXT, n INTEGER, at INTEGER, k TEXT, t INTEGER, e TEXT, s TEXT, x TEXT, d TEXT, UNIQUE (sid, n));
`)

const KINDS = new Set(['hello', 'card', 'start', 'screen', 'dialog', 'cancel', 'toast', 'click', 'empty', 'play', 'typed', 'search', 'pick', 'fault', 'back', 'hide', 'show', 'reread', 'reached', 'press', 'return', 'answer', 'end', 'ease', 'bye', 'again', 'crash'])
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
const MAX_ALL = 400_000 // подій усього
const MAX_ONE = 8_000 // подій від однієї людини

const addPerson = db.query('INSERT INTO people (sid, since, seen, info) VALUES (?1, ?2, ?2, ?3) ON CONFLICT (sid) DO UPDATE SET seen = ?2, info = coalesce(people.info, ?3)')
const addEvent = db.query('INSERT OR IGNORE INTO events (sid, n, at, k, t, e, s, x, d) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)')
const countAll = db.query('SELECT count(*) AS n FROM events')
const countOne = db.query('SELECT count(*) AS n FROM events WHERE sid = ?1')

const int = (v: unknown, max = 9e15) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.round(v as number))) : 0)
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '')

const save = db.transaction((sid: string, list: any[]) => {
  const now = Date.now()
  const hello = list.find((e) => e?.e === 'hello')
  const info = hello ? JSON.stringify(hello.d ?? {}) : null
  addPerson.run(sid, now, info && info.length < 800 ? info : null)
  for (const e of list) {
    if (!e || !KINDS.has(e.e)) continue
    const d = e.d === undefined ? null : JSON.stringify(e.d)
    addEvent.run(sid, int(e.n, 1e6), int(e.at), str(e.k, 24) || null, int(e.t, 1e9), e.e, str(e.s, 24), str(e.x, 120), d && d.length < 2400 ? d : null)
  }
})

// ---- захист ----

const hits = new Map<string, number>()
setInterval(() => hits.clear(), 60_000)
const often = (req: Request, max: number) => {
  const who = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'x'
  const n = (hits.get(who) || 0) + 1
  hits.set(who, n)
  return n > max
}
const allowed = (req: Request) => {
  const a = Buffer.from(req.headers.get('x-key') || ''), b = Buffer.from(KEY)
  return KEY.length >= 20 && a.length === b.length && timingSafeEqual(a, b)
}

const head = (req: Request, more: Record<string, string> = {}) => {
  const from = req.headers.get('origin') || ''
  return { ...(SITES.includes(from) ? { 'access-control-allow-origin': from, vary: 'origin' } : {}), 'cache-control': 'no-store', ...more }
}
const json = (req: Request, body: unknown) => {
  const text = JSON.stringify(body), zip = text.length > 2000 && /gzip/.test(req.headers.get('accept-encoding') || '')
  return new Response(zip ? Bun.gzipSync(text) : text, { headers: head(req, { 'content-type': 'application/json; charset=utf-8', ...(zip ? { 'content-encoding': 'gzip' } : {}) }) })
}
const no = (req: Request, status: number) => new Response(null, { status, headers: head(req) })

// ---- адреси ----

Bun.serve({
  port: Number(env.PORT || 3000),
  hostname: '0.0.0.0',
  maxRequestBodySize: 400_000,
  async fetch(req) {
    const { pathname, searchParams } = new URL(req.url)
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: head(req, { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'x-key, content-type', 'access-control-max-age': '86400' }) })
    if (pathname === '/') return new Response('Збирач подій працює', { headers: head(req, { 'content-type': 'text/plain; charset=utf-8' }) })

    if (pathname === '/e' && req.method === 'POST') {
      if (!SITES.includes(req.headers.get('origin') || '')) return no(req, 403)
      if (often(req, 400)) return no(req, 429)
      let body: any
      try { body = JSON.parse(await req.text()) } catch { return no(req, 400) }
      if (!UUID.test(body?.id) || !Array.isArray(body.list) || body.list.length > 400) return no(req, 400)
      if ((countAll.get() as any).n > MAX_ALL || (countOne.get(body.id) as any).n > MAX_ONE) return no(req, 400)
      save(body.id, body.list)
      return no(req, 204)
    }

    if (pathname === '/r' || pathname === '/hide' || pathname === '/wipe') {
      if (often(req, 600)) return no(req, 429)
      if (!allowed(req)) return no(req, 401)
      if (pathname === '/r') {
        const after = int(Number(searchParams.get('after') || 0))
        const rows = db.query('SELECT row, sid, n, at, k, t, e, s, x, d FROM events WHERE row > ?1 ORDER BY row LIMIT 8000').values(after)
        const people = db.query('SELECT sid, since, seen, info, hidden FROM people ORDER BY since').all()
        return json(req, { now: Date.now(), rows, people, more: rows.length === 8000 })
      }
      if (req.method !== 'POST') return no(req, 405)
      if (pathname === '/hide') {
        const { sid, hidden } = await req.json().catch(() => ({}))
        if (!UUID.test(sid || '')) return no(req, 400)
        db.query('UPDATE people SET hidden = ?2 WHERE sid = ?1').run(sid, hidden ? 1 : 0)
        return json(req, { ok: true })
      }
      db.exec('DELETE FROM events WHERE sid IN (SELECT sid FROM people WHERE hidden = 1); DELETE FROM people WHERE hidden = 1')
      return json(req, { ok: true })
    }
    return no(req, 404)
  },
})
console.log('Збирач подій слухає')
