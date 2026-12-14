import { useEffect, useState } from 'react'
import { parseRef } from '../data/bible'
import type { NotebookApi } from '../lib/prayerNotebook'
import BiblePicker, { type PickedPassage } from './BiblePicker'
import SpiritField from './SpiritField'

/**
 * ฟอร์ม "➕ เพิ่มข้อพระคัมภีร์" (การ์ดเล็กที่คลายออกได้) — ใช้ทั้งในหน้ารายการหมวดและในหมวด
 *  · พิมพ์ชื่อเล่มแค่ 1–2 ตัว → มีรายการเล่มที่ตรงให้เลือก → เลือกบท → แตะเลขข้อ (ติดกัน/เว้นข้อ/ข้อเดียว)
 *  · ✍️ เขียนเอง/วางข้อความเองได้ · 🕊️ ความหมายฝ่ายวิญญาณ · เลือกหมวดที่จะบันทึกก่อนกดบันทึก
 */
export default function AddVerseCard({ nb, cat, catNames, defaultOpen, onSaved, hero = false }: {
  nb: NotebookApi
  /** หมวดตั้งต้นที่จะบันทึกเข้า */
  cat: string
  catNames: string[]
  defaultOpen: boolean
  /** บันทึกแล้ว: หมวดที่บันทึกเข้า + ชื่อข้ออ้างอิง */
  onSaved: (category: string, label: string) => void
  /** ทำให้ปุ่มหัวการ์ดเด่น (หน้ารายการหมวด) */
  hero?: boolean
}) {
  const [addOpen, setAddOpen] = useState(defaultOpen)
  const [passage, setPassage] = useState<PickedPassage | null>(null)
  const [spirit, setSpirit] = useState('') // ความหมายฝ่ายวิญญาณของข้อที่กำลังจะบันทึก
  const [saveCat, setSaveCat] = useState(cat) // หมวดที่จะบันทึกเข้า (ตั้งต้น = หมวดที่เปิดอยู่/เลือกอยู่)
  useEffect(() => setSaveCat(cat), [cat])
  const [manual, setManual] = useState('')
  const [pickerKey, setPickerKey] = useState(0)
  // ---- ✍️ เขียนเอง: พิมพ์/วางข้ออ้างอิงและข้อความเอง (เช่น ตามพระคัมภีร์เล่มที่ใช้อยู่) ----
  const [custom, setCustom] = useState(false)
  const [cLabel, setCLabel] = useState('')
  const [cText, setCText] = useState('')
  const cLines = cText.split('\n').map((x) => x.trim()).filter(Boolean)
  const done = (label: string) => {
    try { localStorage.setItem('khatha.sm.lastCat', saveCat) } catch { /* ignore */ }
    onSaved(saveCat, label)
  }
  const saveCustom = () => {
    const title = cLabel.trim()
    if (!title || !cLines.length) return
    const r = parseRef(title)
    const first = r?.verses[0] ?? 1
    const nums = r && r.verses.length === cLines.length ? r.verses : cLines.map((_, i) => first + i)
    nb.add({ title, category: saveCat, refs: [], story: '', cheer: spirit.trim(), text: cLines.map((t, i) => `${nums[i]}\t${t}`).join('\n'), notes: '' })
    setCLabel(''); setCText(''); setSpirit(''); setCustom(false)
    done(title)
  }
  const content = passage ? (passage.lines.length ? passage.lines : manual.split('\n').map((x) => x.trim()).filter(Boolean)) : []
  const save = () => {
    if (!passage || !content.length) return
    nb.add({ title: passage.label, category: saveCat, refs: [], story: '', cheer: spirit.trim(), text: (passage.lines.length ? passage.lines.map((t, i) => `${passage.verses[i]}\t${t}`) : content.map((t, i) => `${passage.verses[i] ?? passage.verses[0] + i}\t${t}`)).join('\n'), notes: '' })
    const label = passage.label
    setPassage(null)
    setSpirit('')
    setManual('')
    setPickerKey(pickerKey + 1) // ล้างช่องเลือก เตรียมใส่ข้อถัดไป
    done(label)
  }

  return (
    <section className={`card sm-add edit-only${hero ? ' sm-add--hero' : ''}`} aria-label="เพิ่มข้อพระคัมภีร์">
      <button type="button" className="sm-add__head" id="sm-add-toggle" aria-expanded={addOpen} onClick={() => setAddOpen(!addOpen)}>
        <b>➕ เพิ่มข้อพระคัมภีร์</b><span>{addOpen ? '▴ ย่อ' : '▾ คลายออกเพื่อบันทึก'}</span>
      </button>
      {addOpen && <div className="sm-add__body">
      <div className="sv-row">
        <button type="button" className={`btn ${custom ? 'btn--gold' : 'btn--ghost'}`} id="sm-custom-toggle" aria-pressed={custom} onClick={() => setCustom(!custom)}>✍️ เขียนเอง / วางข้อความเอง</button>
      </div>
      {custom ? (
        <div className="sm-custom">
          <p className="source-note">พิมพ์หรือวางข้อความเองได้ทุกข้อ (เช่น ตามพระคัมภีร์เล่มที่ใช้อยู่ หรือข้อความที่ไม่มีในฉบับ 1971) — แยกแต่ละข้อขึ้นบรรทัดใหม่</p>
          {passage?.lines.length ? <button type="button" className="btn btn--ghost" id="sm-custom-fill" onClick={() => { setCLabel(passage.label); setCText(passage.lines.join('\n')) }}>📋 ใช้ข้อที่เลือกไว้ด้านล่างเป็นต้นแบบ แล้วแก้ไขเอง</button> : null}
          <label>ข้ออ้างอิง / หัวข้อ
            <input id="sm-custom-label" type="text" value={cLabel} onChange={(e) => setCLabel(e.target.value)} placeholder="เช่น สดุดี 127:1" />
          </label>
          <label>ข้อความ
            <textarea id="sm-custom-text" rows={5} value={cText} onChange={(e) => setCText(e.target.value)} placeholder="พิมพ์หรือวางข้อความที่นี่ (หลายข้อ: บรรทัดละข้อ)" />
          </label>
          <SpiritField label={cLabel.trim()} lines={cLines.map((t, i) => ({ n: i + 1, t }))} value={spirit} onChange={setSpirit} idPrefix="spc" />
        <label className="sm-savecat">💾 บันทึกเข้าหมวด
        <select id="sm-savecat" aria-label="บันทึกเข้าหมวด" value={saveCat} onChange={(e) => setSaveCat(e.target.value)}>
          <option value="">ไม่มีหมวด</option>
          {[...catNames, ...(saveCat && !catNames.includes(saveCat) ? [saveCat] : [])].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
          <button type="button" className="btn btn--gold" id="sm-custom-save" disabled={!cLabel.trim() || !cLines.length} onClick={saveCustom}>💾 บันทึกข้อนี้</button>
        </div>
      ) : null}
      <BiblePicker key={pickerKey} onChange={setPassage} />
      <div className="sm-content" aria-live="polite">
        <p className="sm-content__h">เนื้อหา</p>
        {!passage ? <p className="source-note">เลือกเล่ม บท และแตะเลขข้อ เนื้อหาจะขึ้นที่นี่</p>
          : passage.lines.length ? (
            <ol className="sm-verses">
              {passage.lines.map((t, i) => <li key={i} value={passage.verses[i]}>{t}</li>)}
            </ol>
          ) : (
            <label className="sm-manual">
              <span className="source-note">โหลดข้อความจากพระคัมภีร์ไม่ได้ (อาจไม่มีอินเทอร์เน็ต) — พิมพ์ข้อความเอง แยกแต่ละข้อขึ้นบรรทัดใหม่</span>
              <textarea id="sm-manual" rows={4} value={manual} onChange={(e) => setManual(e.target.value)} />
            </label>
          )}
      </div>
      {!custom && <>
          <SpiritField label={passage?.label ?? ''} lines={(passage?.lines ?? []).map((t, i) => ({ n: passage!.verses[i], t }))} value={spirit} onChange={setSpirit} autoFill idPrefix="sp" />
        <label className="sm-savecat">💾 บันทึกเข้าหมวด
        <select id="sm-savecat" aria-label="บันทึกเข้าหมวด" value={saveCat} onChange={(e) => setSaveCat(e.target.value)}>
          <option value="">ไม่มีหมวด</option>
          {[...catNames, ...(saveCat && !catNames.includes(saveCat) ? [saveCat] : [])].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </label>
      <button type="button" className="btn btn--gold" disabled={!passage || !content.length} onClick={save}>💾 บันทึกข้อนี้</button></>}
      </div>}
    </section>
  )
}
