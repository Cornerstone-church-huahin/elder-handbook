// หน้ารายการหมวด (ท่องจำคัมภีร์): ปุ่ม "➕ เพิ่มข้อพระคัมภีร์" บนหน้านี้ — พิมพ์ชื่อเล่ม 1–2 ตัวแล้วมีรายการเล่มให้เลือก → บท → ข้อ → เลือกหมวด → บันทึก
import { chromium } from 'playwright'
const URL = process.env.URL || 'http://localhost:4173/'
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
let fail = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) fail++ }
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
await p.goto(URL + '#/notebook/1'); await p.waitForSelector('#nb-catsel')
await p.click('[aria-label="จัดการหมวด"]')
for (const n of ['หมวดเอ', 'หมวดบี']) { await p.fill('[aria-label="ชื่อหมวดใหม่"]', n); await p.getByRole('button', { name: '💾 บันทึกหมวด' }).click() }
await p.click('[aria-label="จัดการหมวด"]')
const tog = p.locator('#sm-add-toggle')
check(await tog.count() === 1 && (await tog.textContent()).includes('เพิ่มข้อพระคัมภีร์') && await tog.getAttribute('aria-expanded') === 'false', 'the category-list page has an “➕ เพิ่มข้อพระคัมภีร์” button (collapsed)')
const tb = await tog.boundingBox(); const bar = await p.locator('#nb-catsel').boundingBox(); check(tb.y < 500 && tb.y > bar.y, 'it sits near the top, right under the category selector')
await tog.click(); await p.waitForSelector('#bp-book')
// พิมพ์ 2 ตัว → มีรายการเล่ม
await p.fill('#bp-book', 'สด'); await p.waitForSelector('.bp__hits')
let hits = await p.locator('.bp__hits').first().innerText(); check(hits.includes('สดุดี'), '2 letters “สด” → suggests สดุดี: ' + hits.replace(/\n/g, ' | ').slice(0, 50))
await p.fill('#bp-book', 'ยอ'); await p.waitForTimeout(150); hits = await p.locator('.bp__hits').first().innerText(); check(hits.includes('ยอห์น'), '2 letters “ยอ” → suggests ยอห์น (and 1/2/3 ยอห์น)')
await p.fill('#bp-book', 'สด'); await p.click('.bp__hits >> text=สดุดี'); await p.selectOption('#bp-ch', '23')
await p.click('[aria-label="ข้อ 1"]'); await p.click('[aria-label="ข้อ 2"]'); await p.waitForFunction(() => document.querySelectorAll('.sm-verses li').length === 2)
check((await p.locator('.sm-verses li').first().textContent()).length > 10, 'chapter & verses (1, 2) chosen → text appears')
const first = await p.inputValue('#sm-savecat'); check(first === 'หมวดบี' || first === 'หมวดเอ', 'a default category is pre-selected: ' + first)
await p.selectOption('#sm-savecat', 'หมวดบี'); await p.click('text=💾 บันทึกข้อนี้'); await p.waitForTimeout(300)
check((await p.textContent('.nb-sync--ok')).includes('สดุดี 23:1') && (await p.textContent('.nb-sync--ok')).includes('หมวดบี'), 'a confirmation names the verse and the category: ' + (await p.textContent('.nb-sync--ok')).slice(0, 60))
check((await p.locator('.sm-cat', { hasText: 'หมวดบี' }).textContent()).includes('1 ข้อ') && (await p.locator('.sm-cat', { hasText: 'หมวดเอ' }).textContent()).includes('ยังไม่มีข้อ'), 'the category card now shows 1 verse (the other stays empty)')
// ข้อถัดไป: จำหมวดล่าสุด · กรองหมวดแล้วใช้หมวดนั้น
check(await p.inputValue('#sm-savecat') === 'หมวดบี', 'the form stays open and remembers the last category (หมวดบี)')
await p.selectOption('#nb-catsel', { label: /หมวดเอ/ }).catch(async () => { await p.selectOption('#nb-catsel', 'หมวดเอ') })
await p.waitForTimeout(250); check(await p.inputValue('#sm-savecat') === 'หมวดเอ', 'filtering the list to one category makes it the default for the new verse (หมวดเอ)')
// เปิดหมวดแล้วยังเห็นข้อ + ฟอร์มในหมวดยังทำงาน
await p.selectOption('#nb-catsel', '__all'); await p.locator('.sm-cat', { hasText: 'หมวดบี' }).click(); await p.waitForSelector('.sm-item')
check(await p.locator('.sm-item').count() === 1 && (await p.locator('.sm-item').first().textContent()).includes('สดุดี 23:1'), 'the saved verse is inside the category')
check(await p.locator('#sm-add-toggle').count() === 1, 'the same add form is available inside the category too')
check(errs.length === 0, 'no JS errors ' + errs.join(';'))
await b.close(); console.log(fail ? 'FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0)
