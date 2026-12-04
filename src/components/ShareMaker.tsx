import { useState } from 'react'
import BiblePicker, { type PickedPassage } from './BiblePicker'
import ShareVerseSheet from './ShareVerseSheet'

type Saved = { id: string; title: string; lines: { n: number; t: string }[] }

/**
 * แถบที่ 3 "🖼️ ภาพแชร์": สร้างภาพพระคัมภีร์สำหรับแชร์ได้ทันที (เหมือนปุ่ม 📤 บนการ์ด แต่เข้าถึงได้จากแถบบนสุด)
 *  · เลือกเล่ม/บท/ข้อ → กด "สร้างภาพแชร์" → เลือกรูป ปรับกรอบ ลากข้อความ แล้วแชร์
 *  · หรือเลือกจากข้อที่บันทึกไว้ในทุกหมวด
 */
export default function ShareMaker({ saved }: { saved: Saved[] }) {
  const [passage, setPassage] = useState<PickedPassage | null>(null)
  const [sharing, setSharing] = useState<{ label: string; lines: { n: number; t: string }[] } | null>(null)
  const ready = !!passage && passage.lines.length > 0
  return (
    <section className="card sm-sharemaker" id="sm-share-maker" aria-label="สร้างภาพพระคัมภีร์สำหรับแชร์">
      <h2 className="section__title">🖼️ สร้างภาพพระคัมภีร์สำหรับแชร์</h2>
      <p className="source-note">เลือกข้อพระคัมภีร์ → กด “สร้างภาพแชร์” → เลือกรูป ปรับกรอบ ลากข้อความและโลโก้ → แชร์หรือบันทึกภาพ</p>
      <BiblePicker onChange={setPassage} />
      <div className="sm-content" aria-live="polite">
        <p className="sm-content__h">เนื้อหา</p>
        {!passage ? <p className="source-note">เลือกเล่ม บท และแตะเลขข้อ เนื้อหาจะขึ้นที่นี่</p>
          : ready ? <ol className="sm-verses">{passage.lines.map((t, i) => <li key={i} value={passage.verses[i]}>{t}</li>)}</ol>
          : <p className="source-note">โหลดข้อความไม่ได้ (อาจไม่มีอินเทอร์เน็ต) ลองใหม่อีกครั้ง</p>}
      </div>
      <button type="button" className="btn btn--gold" id="sm-make-share" disabled={!ready} onClick={() => passage && setSharing({ label: passage.label, lines: passage.lines.map((t, i) => ({ n: passage.verses[i], t })) })}>🖼️ สร้างภาพแชร์</button>
      {saved.length > 0 && (
        <details className="sm-sharemaker__saved">
          <summary>หรือเลือกจากข้อที่บันทึกไว้ ({saved.length})</summary>
          <ul className="sm-sharemaker__list">
            {saved.map((x) => (
              <li key={x.id}><button type="button" className="btn btn--ghost" aria-label={`สร้างภาพแชร์ ${x.title}`} onClick={() => setSharing({ label: x.title, lines: x.lines })}>🖼️ {x.title}</button></li>
            ))}
          </ul>
        </details>
      )}
      {sharing && <ShareVerseSheet refLabel={sharing.label} lines={sharing.lines} startImage onClose={() => setSharing(null)} />}
    </section>
  )
}
