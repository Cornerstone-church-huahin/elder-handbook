// ท่องจำคัมภีร์: แถบที่ 3 บนสุด "🖼️ ภาพแชร์" — สร้างภาพพระคัมภีร์สำหรับแชร์ได้จากแถบนี้ทันที (เลือกข้อเอง หรือเลือกจากข้อที่บันทึกไว้)
import { chromium } from 'playwright'
import { cardsOpenByDefault } from './_cards-open.mjs'
const URL = process.env.URL || 'http://localhost:4173/'
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' })
cardsOpenByDefault(b)
let fail = 0; const check = (ok, m) => { console.log((ok ? 'PASS ' : 'FAIL ') + m); if (!ok) fail++ }
const ctx = await b.newContext({ viewport: { width: 390, height: 844 } })
const p = await ctx.newPage(); const errs = []; p.on('pageerror', (e) => errs.push(e.message))
await p.goto(URL + '#/notebook/1'); await p.waitForSelector('#nb-catsel')
const tabs = await p.locator('.sm-tab').allTextContents()
check(tabs.length === 3 && tabs[2].includes('ภาพแชร์'), 'the 3rd tab (top right) is labelled “ภาพแชร์”: ' + tabs.join(' | '))
const tb = await p.locator('#sm-tab-share').boundingBox(), gear = await p.locator('.topbar a[aria-label="ตั้งค่า"]').boundingBox()
check(!!tb && !!gear && tb.x + tb.width <= gear.x + 1 && tb.y < 80 && tb.width >= 45, `tab fits in the header, left of the gear (x=${Math.round(tb.x)}, w=${Math.round(tb.width)})`)
// สร้างข้อที่บันทึกไว้ 1 ข้อ (พิมพ์เอง) เพื่อทดสอบรายการลัด
await p.click('[aria-label="จัดการหมวด"]'); await p.fill('[aria-label="ชื่อหมวดใหม่"]', 'ทดสอบ'); await p.getByRole('button', { name: '💾 บันทึกหมวด' }).click(); await p.click('[aria-label="จัดการหมวด"]')
await p.click('[aria-label="เปิดหมวด ทดสอบ"]'); await p.click('#sm-custom-toggle'); await p.fill('#sm-custom-label', 'ข้อของฉัน 1:1'); await p.fill('#sm-custom-text', 'ข้อความทดสอบของฉัน'); await p.click('#sm-custom-save'); await p.waitForTimeout(250)
await p.click('[aria-label="กลับไปหมวดทั้งหมด"]'); await p.waitForSelector('.sm-cats')
await p.click('#sm-tab-share'); await p.waitForSelector('#sm-share-maker')
check(await p.locator('#sm-make-share').isDisabled(), 'create button is disabled until a verse is chosen')
// ทาง ก: เลือกข้อเอง
await p.fill('#bp-book', 'ยอห์น'); await p.click('.bp__hits >> text=ยอห์น'); await p.selectOption('#bp-ch', '3'); await p.click('[aria-label="ข้อ 16"]')
await p.waitForFunction(() => document.querySelectorAll('.sm-verses li').length >= 1)
await p.click('#sm-make-share'); await p.waitForSelector('.sv-canvas', { timeout: 15000 })
check(await p.locator('.sv-canvas').isVisible(), 'pressing “สร้างภาพแชร์” opens the image maker directly on the picture tab')
check((await p.textContent('.sv-text, .sv-tools, .sv-sheet').catch(() => '')).length >= 0 && await p.getByRole('tab', { name: '📷 ภาพ' }).count() === 1, 'image tools (📷 ภาพ …) are available')
await p.keyboard.press('Escape').catch(() => {}); if (await p.locator('.sv-canvas').count()) await p.locator('[aria-label="ปิด"], .sv-close').first().click().catch(() => {})
await p.waitForTimeout(300)
// ทาง ข: เลือกจากข้อที่บันทึกไว้
if (await p.locator('.sv-canvas').count()) await p.goto(URL + '#/notebook/1')
await p.waitForSelector('.sm-tabs'); await p.click('#sm-tab-share'); await p.waitForSelector('.sm-sharemaker__saved')
await p.click('.sm-sharemaker__saved summary'); await p.locator('[aria-label="สร้างภาพแชร์ ข้อของฉัน 1:1"]').click(); await p.waitForSelector('.sv-canvas', { timeout: 15000 })
check(await p.locator('.sv-canvas').isVisible(), 'picking a saved verse from the shortcut list opens the image maker too')
check(errs.length === 0, 'no JS errors ' + errs.join(';'))
await b.close(); console.log(fail ? 'FAILED' : 'ALL PASSED'); process.exit(fail ? 1 : 0)
