// Auditoria Lighthouse reproduzível: build otimizado + vite preview + 3 medições
// por página e perfil, reportando a mediana. Uso: pnpm lighthouse
import { spawn } from 'node:child_process'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import lighthouse from 'lighthouse'
import { launch } from 'chrome-launcher'
import { chromium } from '@playwright/test'

const PORT = Number(process.env.LH_PORT ?? 4180)
const ORIGIN = `http://127.0.0.1:${PORT}`
const RUNS = Number(process.env.LH_RUNS ?? 3)
const OUT = path.resolve('reports/lighthouse')
const PAGES = [
  { name: 'inicio', path: '/' },
  { name: 'detalhe', path: '/nft/nft-1' },
]
const PROFILES = ['mobile', 'desktop']
const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo']

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', shell: process.platform === 'win32' })
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`${command} saiu ${code}`))))
  })
}

async function waitFor(url, timeout = 30_000) {
  const start = Date.now()
  while (Date.now() - start < timeout) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      /* servidor ainda subindo */
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Servidor não respondeu em ${url}`)
}

async function main() {
  if (!process.argv.includes('--skip-build')) await run('pnpm', ['exec', 'vite', 'build'])
  const server = spawn(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', String(PORT), '--strictPort'],
    { stdio: 'ignore' },
  )
  try {
    await waitFor(ORIGIN)
    await mkdir(OUT, { recursive: true })
    const chromePath = process.env.CHROME_PATH ?? chromium.executablePath()
    if (!existsSync(chromePath)) throw new Error(`Chromium não encontrado em ${chromePath}`)
    const results = []
    let userAgent = ''
    for (const profile of PROFILES) {
      for (const page of PAGES) {
        const scores = Object.fromEntries(CATEGORIES.map((c) => [c, []]))
        const metrics = { lcp: [], cls: [], tbt: [], fcp: [] }
        for (let i = 1; i <= RUNS; i++) {
          // Chrome novo a cada medição: cache e service worker frios, condição idêntica.
          const chrome = await launch({
            chromePath,
            chromeFlags: ['--headless=new', '--no-first-run', '--disable-gpu'],
          })
          try {
            const flags = {
              port: chrome.port,
              output: ['html', 'json'],
              logLevel: 'error',
              onlyCategories: CATEGORIES,
              ...(profile === 'desktop'
                ? {
                    formFactor: 'desktop',
                    screenEmulation: { mobile: false, width: 1350, height: 940, deviceScaleFactor: 1, disabled: false },
                    throttling: { rttMs: 40, throughputKbps: 10240, cpuSlowdownMultiplier: 1, requestLatencyMs: 0, downloadThroughputKbps: 0, uploadThroughputKbps: 0 },
                  }
                : {}),
            }
            const result = await lighthouse(`${ORIGIN}${page.path}`, flags)
            const [html, json] = result.report
            const base = `${profile}-${page.name}-${i}`
            await writeFile(path.join(OUT, `${base}.html`), html)
            await writeFile(path.join(OUT, `${base}.json`), json)
            const lhr = result.lhr
            userAgent ||= lhr.environment.hostUserAgent
            for (const c of CATEGORIES) scores[c].push(Math.round(lhr.categories[c].score * 100))
            metrics.lcp.push(lhr.audits['largest-contentful-paint'].numericValue)
            metrics.cls.push(lhr.audits['cumulative-layout-shift'].numericValue)
            metrics.tbt.push(lhr.audits['total-blocking-time'].numericValue)
            metrics.fcp.push(lhr.audits['first-contentful-paint'].numericValue)
            console.log(`${base}: ${CATEGORIES.map((c) => `${c}=${scores[c].at(-1)}`).join(' ')}`)
          } finally {
            await chrome.kill()
          }
        }
        results.push({
          profile,
          page: page.name,
          path: page.path,
          scores: Object.fromEntries(CATEGORIES.map((c) => [c, median(scores[c])])),
          metrics: {
            lcpMs: Math.round(median(metrics.lcp)),
            fcpMs: Math.round(median(metrics.fcp)),
            cls: Number(median(metrics.cls).toFixed(3)),
            tbtMs: Math.round(median(metrics.tbt)),
          },
          runs: { scores, metrics },
        })
      }
    }
    const pkg = JSON.parse(await readFile('node_modules/lighthouse/package.json', 'utf8'))
    const environment = {
      date: new Date().toISOString(),
      lighthouse: pkg.version,
      chromium: (userAgent.match(/(?:Headless)?Chrome\/[\d.]+/) ?? ['?'])[0] + ' (Chromium do Playwright)',
      node: process.version,
      os: `${os.type()} ${os.release()} ${os.arch()}`,
      cpu: os.cpus()[0]?.model,
      memoryGb: Math.round(os.totalmem() / 1e9),
      server: `vite preview (build de produção, mocks MSW ligados) em ${ORIGIN}`,
      runsPerPage: RUNS,
      throttling: 'mobile: padrão Lighthouse (Moto G Power, 4G lento simulado, CPU 4x); desktop: preset desktop (40 ms RTT, 10 Mbps, CPU 1x)',
    }
    await writeFile(path.join(OUT, 'summary.json'), JSON.stringify({ environment, results }, null, 2))
    const rows = results.map(
      (r) =>
        `| ${r.page} | ${r.profile} | ${r.scores.performance} | ${r.scores.accessibility} | ${r.scores['best-practices']} | ${r.scores.seo} | ${r.metrics.lcpMs} ms | ${r.metrics.cls} | ${r.metrics.tbtMs} ms |`,
    )
    const md = [
      '# Lighthouse — mediana de 3 medições',
      '',
      '| Página | Perfil | Performance | Accessibility | Best Practices | SEO | LCP | CLS | TBT |',
      '| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
      ...rows,
      '',
      '## Ambiente',
      '',
      ...Object.entries(environment).map(([k, v]) => `- **${k}**: ${v}`),
      '',
    ].join('\n')
    await writeFile(path.join(OUT, 'summary.md'), md)
    console.log('\n' + md)
  } finally {
    server.kill()
  }
}

main().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
