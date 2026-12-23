import ExcelJS from 'exceljs'
import { createClient } from '@supabase/supabase-js'
import { parse } from './parse.js'

let cache = { at: 0, shifts: [] }

async function load() {
  if (Date.now() - cache.at < 60000) return cache.shifts
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${process.env.SHEET_ID}/export?format=xlsx`)
  if (!r.ok || (r.headers.get('content-type') || '').includes('text/html'))
    throw new Error('الشيت مش متاح. خليه Anyone with the link: Viewer')
  const book = new ExcelJS.Workbook()
  await book.xlsx.load(Buffer.from(await r.arrayBuffer()))
  cache = { at: Date.now(), shifts: parse(book) }
  return cache.shifts
}

const admins = () => (process.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((e) => e.trim())

async function isAdmin(req) {
  const token = (req.headers.authorization || '').replace('Bearer ', '')
  if (!token) return false
  const sb = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY)
  const { data } = await sb.auth.getUser(token)
  return !!data.user?.email && admins().includes(data.user.email.toLowerCase())
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  try {
    const { name, admin, check } = req.query
    if (check) return res.json({ admin: admins().includes(String(check).toLowerCase()) })
    if (admin && !(await isAdmin(req))) return res.status(403).json({ error: 'الحساب ده مش أدمن' })
    const shifts = await load()
    if (admin) return res.json({ shifts })
    if (name) return res.json({ shifts: shifts.filter((s) => s.name === name) })
    res.json({ names: [...new Set(shifts.map((s) => s.name))].sort() })
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}
