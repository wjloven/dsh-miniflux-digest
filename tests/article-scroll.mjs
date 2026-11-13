/**
 * Switching articles must start the new body at the top.
 *
 * The reading pane (`.mrss-article-scroll`) outlives the article: React swaps
 * the children, so a remembered body — prefetched on hover or already read
 * this session — inherited the scrollTop of the article before it and opened
 * mid-way through. Every switch now clears the offset before the swap, while
 * a panel remount of the *same* article still restores its position.
 *
 *   node tests/article-scroll.mjs
 *   node tests/article-scroll.mjs --chromium /path/to/Chromium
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

const PORT = Number(arg('port', 5614))
const DEBUG_PORT = Number(arg('debugPort', 9348))
const CHROME = arg('chromium', '/Applications/Chromium.app/Contents/MacOS/Chromium')
const URL_BASE = `http://127.0.0.1:${PORT}/`

if (!fs.existsSync(CHROME)) {
  console.log(`article-scroll: skipped, no Chromium at ${CHROME}`)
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
    close() { socket.close() },
  }
}

const HELPERS = `(() => {
  window.__pane = () => document.querySelector('.mrss-article-scroll')
  window.__title = () => (document.querySelector('.mrss-article-title')?.textContent || '').trim()
  window.__top = () => Math.round(window.__pane()?.scrollTop ?? -1)
  window.__until = (test, timeout = 15000) => new Promise((resolve, reject) => {
    const start = performance.now()
    const tick = () => {
      let ok = false
      try { ok = test() } catch (error) { return reject(error) }
      if (ok) return resolve(true)
      if (performance.now() - start > timeout) return reject(new Error('timeout waiting for the page'))
      setTimeout(tick, 40)
    }
    tick()
  })
  window.__open = async (index) => {
    const row = [...document.querySelectorAll('.mrss-item')][index]
    if (!row) throw new Error('no row ' + index)
    const rowTitle = (row.querySelector('.mrss-item-title')?.textContent || '').trim()
    row.click()
    await window.__until(() => window.__pane() && window.__title().length > 0 && window.__title() === rowTitle)
    return { title: window.__title(), top: window.__top() }
  }
  window.__scroll = (top) => {
    const pane = window.__pane()
    if (!pane) throw new Error('no reading pane')
    pane.scrollTop = top
    return window.__top()
  }
  window.__next = async (beforeTitle) => {
    const button = document.querySelector('.mrss-reader-head button[aria-label="Next article"]')
      || document.querySelector('.mrss-reader-head [aria-label="reader.next"]')
      || [...document.querySelectorAll('.mrss-reader-head button')].find((node) => /next/i.test(node.getAttribute('aria-label') || ''))
    if (!button) throw new Error('no next button')
    button.click()
    await window.__until(() => window.__title().length > 0 && window.__title() !== beforeTitle)
    return { title: window.__title(), top: window.__top() }
  }
})()`

async function run() {
  const server = spawn(process.execPath, [path.join(root, 'preview/server.mjs'), '--port', String(PORT)], { stdio: 'ignore' })
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mrss-scroll-'))
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--no-sandbox',
    `--remote-debugging-port=${DEBUG_PORT}`,
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    'about:blank',
  ], { stdio: 'ignore' })

  const cleanup = () => {
    chrome.kill('SIGTERM')
    server.kill('SIGTERM')
    try { fs.rmSync(profile, { recursive: true, force: true }) } catch { /* best effort */ }
  }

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
      width: 1360, height: 880, deviceScaleFactor: 1, mobile: false,
    })
    // The preview accepts /action without mutating its data: opening an
    // article that marks itself read would drop the row from the unread list
    // mid-test. This test is about the scroll offset, not the read state.
    await client.send('Page.addScriptToEvaluateOnNewDocument', {
      source: "try { localStorage.setItem('rss-miniflux:prefs', JSON.stringify({ markReadOnOpen: false })) } catch (error) {}",
    })

    const evaluate = async (expression) => {
      const result = await client.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'evaluate failed')
      return result.result?.value
    }

    await client.send('Page.navigate', { url: URL_BASE })
    const until = Date.now() + 20_000
    while (Date.now() < until) {
      if (await evaluate('document.querySelectorAll(".mrss-item").length > 3')) break
      await wait(150)
    }
    await evaluate(HELPERS)

    const log = {}

    // 1. First article: scroll it down.
    log.first = await evaluate('window.__open(0)')
    assert.equal(log.first.top, 0, 'the first article does not start at the top')
    assert.equal(await evaluate('window.__scroll(700)'), 700, 'the reading pane did not scroll')

    // 2. Another article: it must start at the top, not where the last one was.
    log.second = await evaluate('window.__open(1)')
    assert.notEqual(log.second.title, log.first.title, 'the second click opened the same article')
    assert.equal(log.second.top, 0, 'the new article inherited the previous scroll offset')

    // 3. Going back to the first article (remembered this session) also starts
    //    at the top — this is the path that used to keep the offset.
    assert.equal(await evaluate('window.__scroll(600)'), 600, 'the reading pane did not scroll')
    log.back = await evaluate('window.__open(0)')
    assert.equal(log.back.title, log.first.title, 'the remembered article is not the one that was opened')
    assert.equal(log.back.top, 0, 'a remembered article inherited the previous scroll offset')

    // 4. The toolbar's next button is the same move from the reader itself.
    assert.equal(await evaluate('window.__scroll(500)'), 500, 'the reading pane did not scroll')
    log.next = await evaluate(`window.__next(${JSON.stringify(log.back.title)})`)
    assert.notEqual(log.next.title, log.back.title, 'next stayed on the same article')
    assert.equal(log.next.top, 0, 'the next article inherited the previous scroll offset')

    console.log('[article-scroll] first:', JSON.stringify(log.first))
    console.log('[article-scroll] second:', JSON.stringify(log.second))
    console.log('[article-scroll] back:', JSON.stringify(log.back))
    console.log('[article-scroll] next:', JSON.stringify(log.next))
    console.log('\narticle-scroll ok')
  } finally {
    cleanup()
  }
}

run().catch((error) => {
  console.error(error)
  process.exit(1)
})
