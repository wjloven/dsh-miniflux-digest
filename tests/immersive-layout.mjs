/**
 * Immersive three-column layout.
 *
 * The feeds sidebar and the article list sit directly on a calm, matte
 * unified canvas without glassmorphism; the reader is a floating card, and
 * the empty reader stays on the canvas until an entry is open.
 *
 *   node tests/immersive-layout.mjs
 *   node tests/immersive-layout.mjs --chromium /path/to/Chromium
 */
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '..')
const arg = (name, fallback) => {
  const index = process.argv.indexOf(`--${name}`)
  return index > 0 ? process.argv[index + 1] : fallback
}
const PORT = Number(arg('port', 5630))
const CHROME = arg('chromium', '/Applications/Chromium.app/Contents/MacOS/Chromium')
const DEBUG_PORT = Number(arg('debugPort', 9360))
const URL_BASE = `http://127.0.0.1:${PORT}/`

if (!fs.existsSync(CHROME)) {
  console.log(`immersive-layout: skipped, no Chromium at ${CHROME}`)
  process.exit(0)
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function waitForHttp(url, timeout = 15_000) {
  const until = Date.now() + timeout
  while (Date.now() < until) {
    try {
      const response = await fetch(url)
      if (response.ok) return response
    } catch {
      // not up yet
    }
    await wait(120)
  }
  throw new Error(`timed out waiting for ${url}`)
}

async function connect(wsUrl) {
  const socket = new WebSocket(wsUrl)
  const pending = new Map()
  const problems = []
  let nextId = 1
  await new Promise((resolve, reject) => {
    socket.addEventListener('open', resolve, { once: true })
    socket.addEventListener('error', reject, { once: true })
  })
  socket.addEventListener('message', (event) => {
    let message
    try {
      message = JSON.parse(String(event.data))
    } catch {
      return
    }
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params?.exceptionDetails
      problems.push(details?.exception?.description || details?.text || 'exception')
    }
    if (message.method === 'Runtime.consoleAPICalled' && message.params?.type === 'error') {
      problems.push(message.params.args.map((item) => item.value ?? item.description ?? '').join(' '))
    }
    const entry = pending.get(message.id)
    if (!entry) return
    pending.delete(message.id)
    if (message.error) entry.reject(new Error(message.error.message))
    else entry.resolve(message.result)
  })
  return {
    send(method, params = {}) {
      const id = nextId++
      socket.send(JSON.stringify({ id, method, params }))
      return new Promise((resolve, reject) => pending.set(id, { resolve, reject }))
    },
    problems,
    close() { socket.close() },
  }
}

const server = spawn(process.execPath, [path.join(root, 'preview/server.mjs'), '--port', String(PORT)], { stdio: 'ignore' })
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mrss-layout-'))
const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', `--remote-debugging-port=${DEBUG_PORT}`,
  `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', 'about:blank',
], { stdio: 'ignore' })

const cleanup = () => {
  chrome.kill('SIGTERM')
  server.kill('SIGTERM')
  try { fs.rmSync(profile, { recursive: true, force: true }) } catch { /* best effort */ }
}

const ALPHA = `(value) => {
  const text = String(value)
  const color = text.match(/^color\\((.+)\\)$/)
  if (color) {
    const slash = color[1].split('/')
    return slash.length > 1 ? Number(slash[1]) : 1
  }
  const match = text.match(/rgba?\\(([^)]+)\\)/)
  if (!match) return 1
  const parts = match[1].split(/[,\\s/]+/).filter(Boolean)
  return parts.length > 3 ? Number(parts[3]) : 1
}`

const PROBE = `(() => {
  const alpha = ${ALPHA}
  const rootEl = document.querySelector('.mrss-root')
  const reader = document.querySelector('.mrss-reader')
  const rootStyle = getComputedStyle(rootEl)
  const side = getComputedStyle(document.querySelector('.mrss-side'))
  const list = getComputedStyle(document.querySelector('.mrss-list'))
  const card = getComputedStyle(reader)
  const activeItemEl = document.querySelector('.mrss-item[data-active="true"]')
  const activeItem = activeItemEl ? getComputedStyle(activeItemEl) : null
  return {
    rootBg: rootStyle.backgroundColor,
    rootAlpha: alpha(rootStyle.backgroundColor),
    sideBg: side.backgroundColor,
    sideAlpha: alpha(side.backgroundColor),
    sideBlur: side.backdropFilter || side.webkitBackdropFilter || 'none',
    listBg: list.backgroundColor,
    listAlpha: alpha(list.backgroundColor),
    listBlur: list.backdropFilter || list.webkitBackdropFilter || 'none',
    readerEmpty: reader.getAttribute('data-empty'),
    cardBg: card.backgroundColor,
    cardAlpha: alpha(card.backgroundColor),
    cardRadius: card.borderTopLeftRadius,
    cardBorder: card.borderTopWidth,
    cardShadow: card.boxShadow,
    cardMargin: [card.marginTop, card.marginRight, card.marginBottom, card.marginLeft].map(parseFloat),
    activeItemBg: activeItem ? activeItem.backgroundColor : null,
    activeItemRadius: activeItem ? activeItem.borderTopLeftRadius : null,
    article: Boolean(document.querySelector('.mrss-article')),
  }
})()`

try {
  await waitForHttp(`http://127.0.0.1:${DEBUG_PORT}/json/version`)
  await waitForHttp(URL_BASE)
  const targets = await (await fetch(`http://127.0.0.1:${DEBUG_PORT}/json/list`)).json()
  const page = targets.find((target) => target.type === 'page')
  assert.ok(page, 'no page target in Chromium')
  const client = await connect(page.webSocketDebuggerUrl)
  await client.send('Page.enable')
  await client.send('Runtime.enable')
  await client.send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 900, deviceScaleFactor: 1, mobile: false,
  })

  const evaluate = async (expression) => {
    const result = await client.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'evaluate failed')
    return result.result?.value
  }

  for (const theme of ['light', 'dark']) {
    await client.send('Page.navigate', { url: `${URL_BASE}?theme=${theme}` })
    await wait(800)
    await evaluate(`localStorage.clear(); localStorage.setItem('rss-miniflux:prefs', ${JSON.stringify(JSON.stringify({ locale: 'zh', surface: 'default', theme }))})`)
    await client.send('Page.navigate', { url: `${URL_BASE}?theme=${theme}` })
    await wait(900)

    const before = await evaluate(PROBE)
    console.log(`[${theme}] empty:`, JSON.stringify({
      rootBg: before.rootBg,
      sideAlpha: before.sideAlpha,
      sideBlur: before.sideBlur,
      listAlpha: before.listAlpha,
      listBlur: before.listBlur,
      readerEmpty: before.readerEmpty,
      cardAlpha: before.cardAlpha,
    }))
    assert.ok(before.rootAlpha > 0.9, 'root canvas should be solid and natural')
    assert.equal(before.sideAlpha, 0, 'sidebar should share the unified canvas')
    assert.equal(before.listAlpha, 0, 'article list should share the unified canvas')
    assert.equal(before.sideBlur, 'none', 'sidebar should not use glass blur')
    assert.equal(before.listBlur, 'none', 'list should not use glass blur')
    assert.equal(before.readerEmpty, 'true', 'empty reader should stay on the canvas')
    assert.ok(before.cardAlpha < 0.2, 'empty reader should have no card fill')
    assert.equal(before.cardShadow, 'none', 'empty reader should have no card shadow')
    assert.equal(before.article, false, 'no article should be open yet')

    await evaluate(`document.querySelector('.mrss-item')?.click()`)
    await wait(1000)
    const after = await evaluate(PROBE)
    console.log(`[${theme}] open:`, JSON.stringify({
      readerEmpty: after.readerEmpty,
      cardBg: after.cardBg,
      cardAlpha: after.cardAlpha,
      cardRadius: after.cardRadius,
      cardBorder: after.cardBorder,
      cardMargin: after.cardMargin,
      activeItemBg: after.activeItemBg,
      activeItemRadius: after.activeItemRadius,
      shadow: after.cardShadow !== 'none',
      article: after.article,
    }))
    assert.equal(after.article, true, 'first article did not open')
    assert.equal(after.readerEmpty, null, 'open reader should be a card')
    assert.ok(after.cardAlpha > 0.9, 'card should be opaque for reading')
    assert.notEqual(after.cardBg, after.rootBg, 'floating card surface should contrast with canvas')
    assert.equal(after.cardRadius, '16px', 'card should be rounded')
    assert.equal(after.cardBorder, '1px', 'card should carry a hairline border')
    assert.notEqual(after.cardShadow, 'none', 'card should float with a shadow')
    assert.ok(after.cardMargin.every((value) => value > 0), 'card should be inset from the columns')
    assert.equal(after.activeItemRadius, '10px', 'selected list item should be a rounded card')
    assert.notEqual(after.activeItemBg, after.rootBg, 'selected list item should lift off the canvas')
  }
  assert.deepEqual(client.problems, [], `page errors: ${client.problems.join('; ')}`)
  client.close()
  console.log('immersive-layout ok')
} finally {
  cleanup()
}
