import { useMemo, useRef, useState } from 'react'
import { spaceOf } from '../lib/notebookSpaces'
import type { NotebookApi, NotePrayer } from '../lib/prayerNotebook'
import { SyncLine } from './PrayerNotebook'

/**
 * สมุดข้อคิด · คำคม: บันทึกข้อคิดแต่ละเรื่องเป็นคำคมที่ชัดเจน + ติดหัวข้อ (แท็ก) + ที่มา แล้วค้นหาได้ทันที
 *  · ช่องค้นหา: พิมพ์คำหรือหัวข้อ → กรองสดจากข้อความ/ชื่อเรื่อง/หัวข้อ/ที่มา · แตะหัวข้อเพื่อกรอง (เลือกได้หลายหัวข้อ)
 *  · เก็บใน NotePrayer: text = ข้อคิด/คำคม · title = ชื่อเรื่อง (ไม่บังคับ) · notes = ที่มา · tags = หัวข้อ
 */
const norm = (s: string) => s.toLowerCase().normalize('NFC')
const cleanTag = (t: string) => t.replace(/^#+/, '').replace(/\s+/g, ' ').trim().slice(0, 24)

function TagInput({ value, onChange, suggestions, idPrefix }: { value: string[]; onChange: (v: string[]) => void; suggestions: string[]; idPrefix: string }) {
  const [draft, setDraft] = useState('')
  const add = (raw: string) => {
    const parts = raw.split(/[,，、\n]/).map(cleanTag).filter(Boolean)
    if (!parts.length) return
    onChange([...new Set([...value, ...parts])].slice(0, 12))
    setDraft('')
  }
  const sug = suggestions.filter((t) => !value.includes(t) && (!draft.trim() || norm(t).includes(norm(draft.trim())))).slice(0, 10)
  return (
    <div className="in-taginput">
      <span className="in-label">🏷️ หัวข้อ <small>(ใส่ได้หลายหัวข้อ · ไว้ใช้ค้นหา)</small></span>
      {value.length > 0 && <div className="in-chips">{value.map((t) => <span key={t} className="in-chip">#{t}<button type="button" aria-label={`เอาหัวข้อ ${t} ออก`} onClick={() => onChange(value.filter((x) => x !== t))}>✕</button></span>)}</div>}
      <div className="in-taginput__row">
        <input id={`${idPrefix}-tag`} type="text" value={draft} placeholder="พิมพ์หัวข้อ แล้วกด Enter หรือ ➕" aria-label="หัวข้อ"
          onChange={(e) => { const v = e.target.value; if (/[,，、]$/.test(v)) add(v); else setDraft(v) }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(draft) } }} />
        <button type="button" className="btn btn--ghost" id={`${idPrefix}-tag-add`} disabled={!draft.trim()} onClick={() => add(draft)}>➕</button>
      </div>
      {sug.length > 0 && <div className="in-sug" aria-label="หัวข้อที่เคยใช้">{sug.map((t) => <button type="button" key={t} className="in-chip in-chip--btn" onClick={() => add(t)}>+ {t}</button>)}</div>}
    </div>
  )
}

export default function InsightNotebook({ nb, n }: { nb: NotebookApi; n: number }) {
  const space = spaceOf(n)
  const list = useMemo(() => nb.list ?? [], [nb.list])
  const [q, setQ] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [addOpen, setAddOpen] = useState(() => list.length === 0)
  const [editId, setEditId] = useState<string | null>(null)
  const [text, setText] = useState(''), [title, setTitle] = useState(''), [source, setSource] = useState(''), [tags, setTags] = useState<string[]>([])
  const [delId, setDelId] = useState<string | null>(null)
  const [flash, setFlash] = useState('')
  const top = useRef<HTMLDivElement>(null)

  const allTags = useMemo(() => {
    const m = new Map<string, number>()
    for (const p of list) for (const t of p.tags) m.set(t, (m.get(t) ?? 0) + 1)
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'th'))
  }, [list])

  const tokens = norm(q).split(/\s+/).filter(Boolean)
  const shown = useMemo(() => {
    const scored = list.map((p) => {
      if (!picked.every((t) => p.tags.includes(t))) return null
      const tg = norm(p.tags.join(' ')), ti = norm(p.title), tx = norm(p.text), so = norm(p.notes)
      let score = 0
      for (const k of tokens) {
        const s = (tg.includes(k) ? 3 : 0) + (ti.includes(k) ? 2 : 0) + (tx.includes(k) ? 1 : 0) + (so.includes(k) ? 1 : 0)
        if (!s) return null // ทุกคำที่พิมพ์ต้องเจอ
        score += s
      }
      return { p, score }
    }).filter((x): x is { p: NotePrayer; score: number } => !!x)
    return scored.sort((a, b) => b.score - a.score || b.p.updated - a.p.updated).map((x) => x.p)
  }, [list, tokens.join(' '), picked.join('|')]) // eslint-disable-line react-hooks/exhaustive-deps

  const reset = () => { setEditId(null); setText(''); setTitle(''); setSource(''); setTags([]) }
  const save = () => {
    const body = text.trim()
    if (!body) return
    const data = { title: title.trim(), category: '', refs: [] as string[], story: '', text: body, notes: source.trim(), tags }
    if (editId) nb.update(editId, data); else nb.add(data)
    setFlash(editId ? '✅ แก้ไขแล้ว' : '✅ บันทึกข้อคิดแล้ว'); window.setTimeout(() => setFlash(''), 2500)
    reset()
  }
  const startEdit = (p: NotePrayer) => {
    setEditId(p.id); setText(p.text); setTitle(p.title); setSource(p.notes); setTags(p.tags); setAddOpen(true)
    window.setTimeout(() => top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' }), 50)
  }
  const quote = (p: NotePrayer) => `“${p.text.trim()}”${p.notes ? `\n— ${p.notes}` : ''}${p.tags.length ? `\n${p.tags.map((t) => `#${t}`).join(' ')}` : ''}`
  const copy = async (p: NotePrayer) => {
    try { await navigator.clipboard.writeText(quote(p)); setFlash('📋 คัดลอกแล้ว') } catch { setFlash('คัดลอกไม่ได้ — กดค้างที่ข้อความเพื่อคัดลอกเอง') }
    window.setTimeout(() => setFlash(''), 2500)
  }
  const share = async (p: NotePrayer) => {
    const nav = navigator as Navigator & { share?: (d: { text: string }) => Promise<void> }
    if (nav.share) { try { await nav.share({ text: quote(p) }) } catch { /* ยกเลิก */ } } else await copy(p)
  }
  const toggleTag = (t: string) => setPicked((v) => (v.includes(t) ? v.filter((x) => x !== t) : [...v, t]))

  return (
    <>
      <div className="sm-head"><h1 className="sm-head__t">{space?.icon} {space?.name ?? 'ข้อคิด'} <small>· บันทึกคำคมและข้อคิด</small></h1></div>
      <div ref={top} />
      <section className="card in-search" aria-label="ค้นหาข้อคิด">
        <label className="in-label" htmlFor="in-search">🔎 ค้นหาคำหรือหัวข้อ</label>
        <div className="in-search__row">
          <input id="in-search" type="search" value={q} placeholder="เช่น ความอดทน · ครอบครัว · การให้อภัย" onChange={(e) => setQ(e.target.value)} />
          {(q || picked.length > 0) && <button type="button" className="btn btn--ghost" id="in-clear" onClick={() => { setQ(''); setPicked([]) }}>ล้าง</button>}
        </div>
        {allTags.length > 0 && (
          <div className="in-chips in-chips--filter" role="group" aria-label="หัวข้อทั้งหมด">
            {allTags.map(([t, c]) => <button type="button" key={t} className={`in-chip in-chip--btn${picked.includes(t) ? ' in-chip--on' : ''}`} aria-pressed={picked.includes(t)} onClick={() => toggleTag(t)}>#{t} <small>{c}</small></button>)}
          </div>
        )}
        <p className="source-note in-count" role="status">{q || picked.length ? `พบ ${shown.length} จาก ${list.length} ข้อคิด` : `ทั้งหมด ${list.length} ข้อคิด`}</p>
      </section>

      <section className="card sm-add edit-only" aria-label="บันทึกข้อคิด">
        <button type="button" className="sm-add__head" id="in-add-toggle" aria-expanded={addOpen} onClick={() => setAddOpen(!addOpen)}>
          <b>{editId ? '✏️ แก้ไขข้อคิด' : '➕ บันทึกข้อคิด / คำคม'}</b><span>{addOpen ? '▴ ย่อ' : '▾ คลายออกเพื่อบันทึก'}</span>
        </button>
        {addOpen && (
          <div className="sm-add__body in-form">
            <label className="in-label" htmlFor="in-text">💬 ข้อคิด / คำคม <small>(เขียนให้สั้น ชัด จำง่าย)</small></label>
            <textarea id="in-text" rows={4} value={text} onChange={(e) => setText(e.target.value)} placeholder="เช่น ความรักที่แท้ไม่ใช่การรอให้อีกฝ่ายดีพอ แต่คือการให้ก่อน" />
            <TagInput value={tags} onChange={setTags} suggestions={allTags.map(([t]) => t)} idPrefix="in" />
            <label className="in-label" htmlFor="in-source">📌 ที่มา <small>(ไม่บังคับ — ใครพูด / หนังสือ / พระคัมภีร์ตอนไหน)</small></label>
            <input id="in-source" type="text" value={source} onChange={(e) => setSource(e.target.value)} placeholder="เช่น เทศนาวันอาทิตย์ · ยอห์น 3:16" />
            <label className="in-label" htmlFor="in-title">📝 ชื่อเรื่อง <small>(ไม่บังคับ)</small></label>
            <input id="in-title" type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="เช่น เรื่องความรัก" />
            <div className="sv-row">
              <button type="button" className="btn btn--gold" id="in-save" disabled={!text.trim()} onClick={save}>{editId ? '💾 บันทึกการแก้ไข' : '💾 บันทึกข้อคิด'}</button>
              {(editId || text || title || source || tags.length > 0) && <button type="button" className="btn btn--ghost" id="in-cancel" onClick={reset}>{editId ? 'ยกเลิกการแก้ไข' : 'ล้างฟอร์ม'}</button>}
            </div>
          </div>
        )}
      </section>

      {flash && <p className="nb-sync nb-sync--ok" role="status">{flash}</p>}
      {list.length === 0 && <p className="source-note sm-empty">ยังไม่มีข้อคิด — กด “➕ บันทึกข้อคิด / คำคม” เพื่อบันทึกข้อแรก</p>}
      {list.length > 0 && shown.length === 0 && (
        <div className="in-none">
          <p className="source-note sm-empty">ไม่พบข้อคิดที่ตรงกับ “{[q.trim(), ...picked.map((t) => `#${t}`)].filter(Boolean).join(' ')}”</p>
          <button type="button" className="btn btn--gold edit-only" id="in-add-from-search" onClick={() => { const t = cleanTag(q.trim()); setTags(t ? [...new Set([...picked, t])] : picked); setAddOpen(true); setEditId(null); window.setTimeout(() => top.current?.scrollIntoView({ behavior: 'smooth' }), 50) }}>➕ บันทึกข้อคิดเรื่องนี้</button>
        </div>
      )}
      <ul className="in-list">
        {shown.map((p) => (
          <li key={p.id} className="in-card">
            {p.title && <p className="in-card__title">{p.title}</p>}
            <blockquote className="in-card__q">{p.text}</blockquote>
            {p.notes && <p className="in-card__src">— {p.notes}</p>}
            {p.tags.length > 0 && <div className="in-chips">{p.tags.map((t) => <button type="button" key={t} className={`in-chip in-chip--btn${picked.includes(t) ? ' in-chip--on' : ''}`} onClick={() => toggleTag(t)}>#{t}</button>)}</div>}
            <div className="in-card__btns">
              <button type="button" className="mini" aria-label="คัดลอกข้อคิด" onClick={() => void copy(p)}>📋 คัดลอก</button>
              <button type="button" className="mini" aria-label="แชร์ข้อคิด" onClick={() => void share(p)}>📤 แชร์</button>
              <button type="button" className="mini edit-only" aria-label="แก้ไขข้อคิด" onClick={() => startEdit(p)}>✏️ แก้ไข</button>
              {delId === p.id
                ? <span className="edit-only"><button type="button" className="btn btn--danger" onClick={() => { nb.remove(p.id); setDelId(null) }}>ลบ</button> <button type="button" className="btn btn--ghost" onClick={() => setDelId(null)}>ไม่ลบ</button></span>
                : <button type="button" className="mini edit-only" aria-label="ลบข้อคิด" onClick={() => setDelId(p.id)}>🗑️</button>}
            </div>
          </li>
        ))}
      </ul>
      <SyncLine sync={nb.sync} onRetry={nb.syncNow} list={list} />
    </>
  )
}
