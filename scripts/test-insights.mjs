// สมุดข้อคิด/คำคม (สมุด 2): บันทึกข้อคิด + หัวข้อ + ที่มา · ค้นหาคำ/หัวข้อ · กรองด้วยหัวข้อ (หลายหัวข้อ) · แก้ไข · ลบ · ค้นไม่เจอ → บันทึกเรื่องนี้ · เก็บค้างหลังรีโหลด
import { chromium } from 'playwright'
const URL = process.env.URL || 'http://localhost:4173/'
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
let fail = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) fail++ }
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
await p.goto(URL + '#/'); await p.waitForSelector('.nbk-btn')
check((await p.locator('.nbk-btn').nth(1).textContent()).includes('ข้อคิด'), 'home pill 2 is “ข้อคิด”')
await p.locator('.nbk-btn').nth(1).click(); await p.waitForSelector('#in-search')
check(await p.locator('#in-add-toggle').getAttribute('aria-expanded') === 'true' && await p.locator('#in-search').count() === 1, 'empty notebook: search box + the add form open')
check(await p.locator('#in-save').isDisabled(), 'save disabled while the quote is empty')
const add = async (text, tags, source, title) => {
  if ((await p.locator('#in-add-toggle').getAttribute('aria-expanded')) === 'false') await p.click('#in-add-toggle')
  await p.fill('#in-text', text)
  for (const t of tags) { await p.fill('#in-tag', t); await p.press('#in-tag', 'Enter') }
  if (source) await p.fill('#in-source', source); if (title) await p.fill('#in-title', title)
  await p.click('#in-save'); await p.waitForTimeout(200)
}
await add('ความรักที่แท้ไม่รอให้อีกฝ่ายดีพอ แต่ให้ก่อน', ['ความรัก', 'ครอบครัว'], 'ยอห์น 3:16')
await add('ความอดทนคือการเชื่อว่าพระเจ้าทรงทำงานแม้เรายังมองไม่เห็น', ['ความอดทน', 'ความเชื่อ'], 'เทศนาวันอาทิตย์', 'เรื่องการรอ')
await add('ครอบครัวที่อธิษฐานด้วยกัน จะอยู่ด้วยกันได้นาน', ['ครอบครัว'], '')
check(await p.locator('.in-card').count() === 3, 'three insights saved and shown as quote cards')
check((await p.locator('.in-card').first().textContent()).includes('ครอบครัวที่อธิษฐาน'), 'newest first')
check((await p.locator('.in-card__src').allTextContents()).some((x) => x.includes('ยอห์น 3:16')), 'source is shown under the quote')
const tagsTxt = await p.locator('.in-chips--filter .in-chip').allTextContents()
check(tagsTxt.length === 4 && tagsTxt[0].includes('ครอบครัว') && tagsTxt[0].includes('2'), 'topic list with counts, most used first: ' + tagsTxt.join(' | '))
// ค้นหาด้วยคำ (อยู่ในข้อความ)
await p.fill('#in-search', 'อธิษฐาน'); check(await p.locator('.in-card').count() === 1 && (await p.textContent('.in-count')).includes('พบ 1 จาก 3'), 'search by a word inside the quote')
// ค้นหาด้วยหัวข้อ
await p.fill('#in-search', 'ความอดทน'); check(await p.locator('.in-card').count() === 1, 'search by topic (tag)')
// หลายคำ = ต้องเจอทุกคำ
await p.fill('#in-search', 'ครอบครัว ความรัก'); check(await p.locator('.in-card').count() === 1 && (await p.locator('.in-card').first().textContent()).includes('ให้ก่อน'), 'several words must all match')
// ไม่เจอ → ปุ่มบันทึกเรื่องนี้
await p.fill('#in-search', 'ความกลัว'); check(await p.locator('.in-card').count() === 0 && await p.locator('#in-add-from-search').count() === 1, 'no result → “บันทึกข้อคิดเรื่องนี้” button')
await p.click('#in-add-from-search'); await p.waitForSelector('#in-text')
check((await p.locator('.in-taginput .in-chip').allTextContents()).some((x) => x.includes('ความกลัว')), 'the searched word is pre-filled as the topic')
await p.fill('#in-text', 'ความกลัวหายไปเมื่อเรารู้ว่าพระเจ้าอยู่ด้วย'); await p.click('#in-save'); await p.waitForTimeout(200)
await p.click('#in-clear'); check(await p.locator('.in-card').count() === 4, 'saved from the search; clear restores the full list')
// กรองด้วยหัวข้อ (แตะชิป) · หลายหัวข้อ = AND
await p.locator('.in-chips--filter .in-chip', { hasText: '#ครอบครัว' }).click(); check(await p.locator('.in-card').count() === 2, 'tap a topic chip → filter (2)')
await p.locator('.in-chips--filter .in-chip', { hasText: '#ความรัก' }).click(); check(await p.locator('.in-card').count() === 1, 'two topics selected → both must match (1)')
await p.click('#in-clear')
// แก้ไข
await p.locator('.in-card', { hasText: 'ความอดทน' }).locator('[aria-label="แก้ไขข้อคิด"]').click(); await p.waitForSelector('#in-text')
check((await p.inputValue('#in-text')).includes('ความอดทนคือ') && (await p.inputValue('#in-source')) === 'เทศนาวันอาทิตย์', 'edit loads the saved quote, source and topics')
await p.fill('#in-text', 'ความอดทนคือการไว้ใจพระเจ้าในช่วงรอคอย'); await p.click('#in-save'); await p.waitForTimeout(200)
check((await p.locator('.in-card', { hasText: 'ไว้ใจพระเจ้าในช่วงรอคอย' }).count()) === 1 && await p.locator('.in-card').count() === 4, 'edit saves in place (still 4 cards)')
// รีโหลดแล้วยังอยู่
await p.reload(); await p.waitForSelector('#in-search'); check(await p.locator('.in-card').count() === 4 && await p.locator('#in-add-toggle').getAttribute('aria-expanded') === 'false', 'kept after reload; add card collapsed when the notebook has items')
// ลบ
await p.locator('.in-card').first().locator('[aria-label="ลบข้อคิด"]').click(); await p.locator('.in-card').first().getByRole('button', { name: 'ลบ', exact: true }).click(); await p.waitForTimeout(200)
check(await p.locator('.in-card').count() === 3, 'delete (with confirm) removes one')
// คัดลอก
await ctx.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {})
await p.locator('.in-card').first().locator('[aria-label="คัดลอกข้อคิด"]').click(); await p.waitForTimeout(200)
const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => '')); check(clip.startsWith('“') || (await p.textContent('.nb-sync--ok')).includes('คัดลอก'), 'copy puts “quote — source #tags” on the clipboard')
check(errs.length === 0, 'no JS errors ' + errs.join(';'))
await p.screenshot({ path: '/tmp/claude-0/insights.png' })
await b.close(); console.log(fail ? 'FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0)
