// Production smoke test. No game internals or debug hooks, just browser controls.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { strict as assert } from 'node:assert'
import { existsSync } from 'node:fs'
const server = await preview({ preview: { host: '127.0.0.1', port: 4181, open: false } })
const errors = []
let browser
try {
  browser = await chromium.launch(existsSync(chromium.executablePath()) ? {} : { channel: 'chrome' })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  page.setDefaultTimeout(6000)
  page.on('pageerror', (error) => errors.push(String(error)))
  page.on('response', (r) => {
    if (r.status() >= 400 || !r.url().startsWith(server.resolvedUrls.local[0]))
      errors.push(r.status() + ' ' + r.url())
  })
  await page.addInitScript(() => {
    const pad = {
      connected: true,
      buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })),
      axes: [0, 0],
    }
    window.testPad = pad
    navigator.getGamepads = () => [pad]
  })
  const wait = (selector) => page.locator(selector).first().waitFor()
  const text = (selector) => page.locator(selector).first().textContent()
  const key = async (k) => {
    await page.keyboard.press(k)
    await page.waitForTimeout(65)
  }
  const btn = async (i) => {
    await page.evaluate((i) => {
      testPad.buttons[i] = { pressed: true, value: 1 }
    }, i)
    await page.waitForTimeout(88)
    await page.evaluate((i) => {
      testPad.buttons[i] = { pressed: false, value: 0 }
    }, i)
    await page.waitForTimeout(80)
  }
  const click = (i) => page.locator('[data-i="' + i + '"]').click()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('royalball.v1')))
  await page.goto(server.resolvedUrls.local[0])
  await wait('.home')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [854, 480],
    [1366, 768],
    [1024, 768],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(110)
    const box = await page.locator('#game').boundingBox()
    assert.ok(Math.abs(box.width / box.height - 16 / 9) < 0.003)
    for (const node of await page.locator('.home .item,.word,.hints').all()) {
      const b = await node.boundingBox()
      assert.ok(
        b.x >= box.x &&
          b.y >= box.y &&
          b.x + b.width <= box.x + box.width &&
          b.y + b.height <= box.y + box.height,
      )
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await btn(13)
  assert.match(await text('.selected'), /Team Selection/)
  assert.match(await text('.hints'), /D-pad/)
  await btn(0)
  await wait('.sides')
  await btn(15)
  await btn(13)
  await btn(15)
  assert.equal((await saved()).home, 2)
  assert.equal((await saved()).away, 3)
  await key('ArrowDown')
  await key('ArrowLeft')
  assert.equal((await saved()).level, 0)
  await click(3)
  await wait('.introcard')
  await key('Enter')
  await wait('.restartlabel')
  await page.waitForTimeout(950)
  await btn(0)
  await wait('.hud:has(#call.play)')
  assert.doesNotMatch(await text('#name'), /Yuri/)
  await page.evaluate(() => {
    testPad.axes = [0.78, 0.33]
    testPad.buttons[7] = { value: 0.7, pressed: true }
  })
  await page.waitForTimeout(500)
  await page.evaluate(() => {
    testPad.axes = [0, 0]
    testPad.buttons[7] = { value: 0, pressed: false }
    testPad.connected = false
  })
  await wait('.page-pause')
  assert.doesNotMatch(await text('.hints'), /D-pad/)
  await page.evaluate(() => {
    testPad.connected = true
  })
  await key('Escape')
  await wait('.hud')
  await btn(9)
  await wait('.page-pause')
  await click(2)
  await key('ArrowDown')
  await key('ArrowLeft')
  assert.equal((await saved()).music, 40)
  await key('ArrowDown')
  await key('ArrowLeft')
  assert.equal((await saved()).sound, 70)
  await key('m')
  assert.ok((await saved()).muted)
  await key('m')
  await key('Escape')
  await click(3)
  assert.equal(await page.locator('.controls kbd').count(), 14)
  await key('Escape')
  await btn(9)
  await wait('.hud')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await wait('.page-pause')
  await click(4)
  await click(2)
  await click(0)
  await wait('.hud')
  for (let i = 0; i < 5; i++) {
    await wait('.hud:has(#call.play)')
    await page.keyboard.down(i % 2 ? 'ArrowDown' : 'ArrowUp')
    await page.keyboard.down('l')
    await page.waitForTimeout(604)
    await page.keyboard.up('l')
    await page.keyboard.up(i % 2 ? 'ArrowDown' : 'ArrowUp')
    await wait('.goalcard')
    await key('Enter')
  }
  await wait('.page-result')
  assert.match(await text('.scoreline'), /\/ 5/)
  await wait('.watch')
  await key('c')
  await wait('.replay')
  await page.waitForTimeout(400)
  await key('Enter')
  await wait('.page-result')
  await click(0)
  await wait('.hud')
  assert.match(await text('#clock'), /SHOT 1/)
  await key('Escape')
  await click(4)
  await click(2)
  await click(1)
  await wait('.introcard')
  await key('Enter')
  await wait('.restartlabel')
  await page.waitForTimeout(1000)
  await key('j')
  await key('t')
  await wait('.restartlabel')
  assert.equal(await text('#clock'), 'TRAINING')
  await page.reload()
  await wait('.home')
  await click(1)
  assert.equal(await text('.clubname'), 'Maré Alta')
  await page.evaluate(() => {
    navigator.getGamepads = () => {
      throw new DOMException('Blocked by embed', 'SecurityError')
    }
  })
  await key('Escape')
  await wait('.home')
  await key('Enter')
  await wait('.sides')
  assert.deepEqual(errors, [])
  console.log(
    'Browser checks passed for four viewports, gamepad, settings, pause, training, replay and rematch.',
  )
} finally {
  await browser?.close()
  await server.close()
}
