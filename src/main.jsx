import { createRoot } from 'react-dom/client'
import { useEffect, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import './style.css'

const sb = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)

async function api(query = '', token) {
  const r = await fetch('/api/schedule' + query, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  const d = await r.json()
  if (!r.ok) throw new Error(d.error)
  return d
}
const COLORS = { CS: 'var(--cs)', ART: 'var(--art)', V: 'var(--v)', MEDIA: 'var(--media)', L: 'var(--l)', LAW: 'var(--law)', H: 'var(--h)', NUR: 'var(--nur)' }
const count = (list, key) => list.reduce((m, s) => ((m[key(s)] = (m[key(s)] || 0) + 1), m), {})

function Login({ onLogin }) {
  const [msg, setMsg] = useState('')
  const [needPass, setNeedPass] = useState(false)
  async function submit(e) {
    e.preventDefault()
    const f = Object.fromEntries(new FormData(e.target))
    const email = f.email.trim().toLowerCase()
    try {
      if ((await api('?check=' + encodeURIComponent(email))).admin) {
        if (!f.password) { setNeedPass(true); return setMsg('اكتب باسورد الأدمن') }
        const { error } = await sb.auth.signInWithPassword({ email, password: f.password })
        return setMsg(error ? 'الباسورد غلط أو الحساب مش معمول' : '')
      }
    } catch (err) { return setMsg(err.message) }
    const { error } = await sb.from('proctors').insert({ name: f.name.trim(), email })
    if (error) console.warn('Supabase:', error.message) // الحفظ ما يمنعش الدخول
    onLogin({ name: f.name.trim(), email })
  }
  return (
    <div className="login-page"><div className="login-card">
      <img className="login-logo" src="/ECU-Logo.png" alt="ECU" />
      <h1>لوحة المراقبة</h1>
      <p className="login-sub">جدول مراقبات الامتحانات</p>
      <form className="login-form" onSubmit={submit}>
        <label>الاسم<input name="name" placeholder="اكتب اسمك الكامل" required /></label>
        <label>الإيميل<input name="email" type="email" placeholder="example@email.com" dir="ltr" required /></label>
        {needPass && <label>الباسورد<input name="password" type="password" dir="ltr" autoFocus /></label>}
        {msg && <p className="login-error">{msg}</p>}
        <button>دخول</button>
      </form>
    </div></div>
  )
}

const Header = ({ name, onExit }) => (
  <header className="header"><div className="container header-inner">
    <img className="header-logo" src="/ECU-Logo.png" alt="ECU" />
    <div className="header-text"><h1>لوحة المراقبة</h1><p>الجامعة المصرية الصينية</p></div>
    <div className="header-user"><span className="user-name">{name}</span><button className="btn-logout" onClick={onExit}>خروج</button></div>
  </div></header>
)

function Schedule({ user, onExit }) {
  const [names, setNames] = useState([])
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState(null)
  const [shifts, setShifts] = useState([])
  const [msg, setMsg] = useState('')
  useEffect(() => { api().then((d) => setNames(d.names)).catch((e) => setMsg(e.message)) }, [])
  const open = (n) => { setPicked(n); setShifts([]); api('?name=' + encodeURIComponent(n)).then((d) => setShifts(d.shifts)).catch((e) => setMsg(e.message)) }
  const times = count(shifts, (s) => s.day + s.time)
  const found = names.filter((n) => n.toLowerCase().includes(q.trim().toLowerCase()))
  return (
    <><Header name={user.name} onExit={onExit} />
    <main className="container">
      <section className="search-section">
        <div className="search-box"><input type="search" placeholder="اكتب اسمك هنا..." value={q} onChange={(e) => { setQ(e.target.value); setPicked(null) }} /></div>
      </section>
      {msg && <div className="update-banner">{msg}</div>}
      {!q.trim() && <div className="empty"><h3>ابدأ بالبحث</h3><p>اكتب اسمك أو جزء منه</p></div>}
      {q.trim() && !picked && <div className="results">{found.map((n) => <button className="person-btn" key={n} onClick={() => open(n)}>{n}</button>)}</div>}
      {picked && <>
        <div className="person-card"><h2>{picked}</h2></div>
        {Object.keys(count(shifts, (s) => s.day)).map((day) => (
          <div className="day-block" key={day}>
            <h3 className="day-header">{pretty(day)}</h3>
            {shifts.filter((s) => s.day === day).map((s, i) => (
              <div className={`shift-card ${times[s.day + s.time] > 1 ? 'has-conflict' : ''}`} key={i}>
                <div className="shift-top">
                  <div><div className="period">{s.lead && <span className="resp-tag">مسؤول</span>}</div><div className="time">{s.time}</div></div>
                  <div className="hall">{s.hall}</div>
                </div>
                <div className="exam-college"><span className="dot" style={{ background: COLORS[s.college] || '#999' }} />لجنة {s.college}</div>
                <div className="colleagues"><strong>مع:</strong> {s.mates.join(' · ')}</div>
              </div>
            ))}
          </div>
        ))}
      </>}
    </main></>
  )
}

// "الاربعاء 2312 ..." = 23/12 ، و "... 201 ..." = 20/1
const START_YEAR = 2026
function dateOf(tab) {
  const t = tab.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
  let m = t.match(/(\d{1,2})\s*[-._ ]\s*(\d{1,2})/)
  if (!m) m = t.match(/(\d{1,2})(12)(?!\d)/) || t.match(/(\d{1,2})([1-9])(?!\d)/)
  if (!m) return null
  return new Date(+m[2] >= 9 ? START_YEAR : START_YEAR + 1, m[2] - 1, +m[1])
}

function pretty(tab) {
  const d = dateOf(tab)
  if (!d) return tab
  const weekday = d.toLocaleDateString('ar-EG', { weekday: 'long' })
  const period = /تاني|ثاني/.test(tab) ? ' - الفترة التانية' : /اول|أول/.test(tab) ? ' - الفترة الأولى' : ''
  return `${weekday} ${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()}${period}`
}

const Bar = ({ label, value, max, done, note }) => (
  <div style={{ display: 'grid', gridTemplateColumns: '130px 1fr 34px', gap: 8, alignItems: 'center', marginBottom: 6, fontSize: '.85rem', opacity: done ? 0.45 : 1 }}>
    <span style={{ textDecoration: done ? 'line-through' : 'none' }}>{label} {note}</span>
    <div><div style={{ height: 14, width: `${(value / max) * 100}%`, background: done ? '#999' : '#C8161D' }} /></div>
    <strong>{value}</strong>
  </div>
)

function Charts({ shifts }) {
  const [, tick] = useState(0)
  useEffect(() => { const id = setInterval(() => tick((n) => n + 1), 60000); return () => clearInterval(id) }, [])
  const today = new Date(new Date().setHours(0, 0, 0, 0))

  const days = new Map()
  for (const s of shifts) {
    const date = dateOf(s.day)
    const key = date ? date.getTime() : s.day
    if (!days.has(key)) days.set(key, { date, label: date ? date.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'numeric' }) : s.day, set: new Set() })
    days.get(key).set.add(s.day + s.time + s.hall)
  }
  const list = [...days.values()].sort((a, b) => (a.date || 0) - (b.date || 0))
  const max = Math.max(1, ...list.map((d) => d.set.size))
  const left = list.filter((d) => !d.date || d.date >= today).reduce((n, d) => n + d.set.size, 0)

  const colleges = Object.entries(count(shifts, (s) => s.name.match(/\(([^()]+)\)\s*$/)?.[1].trim().toUpperCase() || 'غير محدد'))
    .sort((a, b) => b[1] - a[1])
  const known = colleges.filter(([c]) => c !== 'غير محدد')

  return (
    <>
      <h3 className="day-header">اللجان المتبقية: {left}</h3>
      <div className="person-card">
        {list.map((d) => <Bar key={d.label} label={d.label} value={d.set.size} max={max} done={d.date && d.date < today} note={d.date?.getTime() === today.getTime() ? '(النهارده)' : ''} />)}
      </div>
      <h3 className="day-header">الكليات المشاركة: {known.length}</h3>
      <div className="person-card">
        {known[0] && <p>الأكثر مشاركة: <strong>{known[0][0]}</strong> ({known[0][1]} تكليف)</p>}
        {colleges.map(([c, n]) => <Bar key={c} label={c} value={n} max={colleges[0][1]} />)}
      </div>
    </>
  )
}

function Admin({ session }) {
  const [shifts, setShifts] = useState(null)
  const [msg, setMsg] = useState('')
  const [q, setQ] = useState('')
  useEffect(() => { api('?admin=1', session.access_token).then((d) => setShifts(d.shifts)).catch((e) => setMsg(e.message)) }, [session.access_token])
  const exit = () => sb.auth.signOut()
  if (!shifts) return <div className="loading"><p>{msg || 'جاري التحميل...'}</p><button className="btn-check" onClick={exit}>خروج</button></div>
  const people = Object.entries(count(shifts, (s) => s.name)).sort((a, b) => b[1] - a[1])
  const stats = [['المراقبين', people.length], ['اللجان', Object.keys(count(shifts, (s) => s.day + s.time + s.hall)).length], ['التكليفات', shifts.length],
    ['التعارضات', Object.values(count(shifts, (s) => s.name + s.day + s.time)).filter((n) => n > 1).length]]
  return (
    <><Header name="الأدمن" onExit={exit} />
    <main className="container">
      <div className="stats">{stats.map(([l, v]) => <div className="shift-card" key={l}><b>{v}</b>{l}</div>)}</div>
      <Charts shifts={shifts} />
      <section className="search-section">
        <h3 className="day-header">لجان كل مراقب</h3>
        <div className="search-box"><input type="search" placeholder="بحث بالاسم" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </section>
      {people.filter(([n]) => n.includes(q)).map(([n, c]) => <div className="shift-card row" key={n}><span>{n}</span><strong>{c}</strong></div>)}
    </main></>
  )
}

function App() {
  const [session, setSession] = useState(undefined)
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('proctor') || 'null'))
  useEffect(() => {
    sb.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])
  if (session === undefined) return null
  if (session) return <Admin session={session} />
  const save = (u) => { u ? localStorage.setItem('proctor', JSON.stringify(u)) : localStorage.removeItem('proctor'); setUser(u) }
  return user ? <Schedule user={user} onExit={() => save(null)} /> : <Login onLogin={save} />
}

createRoot(document.getElementById('root')).render(<App />)
