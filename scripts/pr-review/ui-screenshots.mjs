// UI screenshots check: every UI PR needs GitHub-hosted Before and After images,
// and any After image must be fresh (see proof-freshness.mjs, shared verbatim across repos).
// Run by .github/workflows/ui-screenshots.yml: GITHUB_TOKEN, GITHUB_REPOSITORY, PR_NUMBER.
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { checkProofFreshness, extractImages } from './proof-freshness.mjs'

// Generated public/static-home.* and src/generated/** follow their sources and are not counted.
const UI = /^src\/(app|components)\/.+\.(tsx|jsx|css)$|^src\/data\/.+\.ts$|^public\/.+\.(png|jpe?g|gif|webp|svg|ico)$/
const IGNORE = /(^|\/)(__tests__|tests?|e2e)\/|\.(test|spec)\.[jt]sx?$|^src\/app\/api\//
const LABEL = 'no-screenshots'

// GitHub-hosted image: PR uploads, or a raw/blob image path in this repo.
const hosted = (u, owner, repo) => {
  let x
  try { x = new URL(u) } catch { return false }
  const h = x.hostname.toLowerCase()
  const p = decodeURIComponent(x.pathname).toLowerCase()
  const here = `/${owner}/${repo}/`.toLowerCase()
  const img = /\.(png|jpe?g|gif|webp|svg)$/.test(p)
  if (x.protocol !== 'https:') return false
  if (h === 'user-images.githubusercontent.com' || h === 'private-user-images.githubusercontent.com') return p.length > 1
  if (h === 'github.com') return /^\/user-attachments\/assets\/[\w-]+$/.test(p) || (img && p.startsWith(here) && /^\/[^/]+\/[^/]+\/(blob|raw)\//.test(p))
  if (h === 'raw.githubusercontent.com') return img && p.startsWith(here)
  return false
}

// An image is Before/After by its alt text, its table column header, or the nearest label line above it.
const kind = (s) => (String(s).match(/\b(before|after)\b/i) || [])[1]?.toLowerCase()
const both = (s) => ['before', 'after'].filter((k) => new RegExp(`\\b${k}\\b`, 'i').test(s))

/** @returns {Array<{url: string, kind: 'before'|'after', context: string[]}>} context = [alt, table header, label line] */
export function findBeforeAfterImages(body, owner, repo) {
  const found = []
  let label
  let labelLine = ''
  let header
  for (const line of (body || '').replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    const row = /^\s*\|/.test(line)
    if (!row) header = undefined
    const imgs = [...extractImages(line)]
    if (!imgs.length) {
      if (row && !header && !/^[\s|:-]+$/.test(line)) header = line.split('|')
      else if (!row && /^\W*(\w+\W+){0,2}(before|after)\b/i.test(line)) [label, labelLine] = [kind(line), line]
      continue
    }
    for (const { url, alt, index } of imgs) {
      if (!hosted(url, owner, repo)) continue
      const column = (row && header?.[line.slice(0, index).split('|').length - 1]) || ''
      const columnKinds = both(column)
      let ks = both(alt)
      if (!ks.length) ks = columnKinds
      if (!ks.length && label) ks = [label]
      ks.forEach((k) => {
        const context = [alt, !columnKinds.length || columnKinds.includes(k) ? column : '', label === k ? labelLine : '']
        found.push({ url, kind: k, context })
      })
    }
  }
  return found
}

/** Existing Before/After presence rule. @returns {{status: 'skipped-label'|'no-ui'|'pass'|'fail', message: string}} */
export function evaluate({ files, body, labels, owner, repo }) {
  if (labels.includes(LABEL)) return { status: 'skipped-label', message: `Label "${LABEL}" present: screenshot check skipped.` }
  const ui = files.filter((f) => UI.test(f) && !IGNORE.test(f))
  if (!ui.length) return { status: 'no-ui', message: 'No UI files changed.' }
  const found = new Set(findBeforeAfterImages(body, owner, repo).map((i) => i.kind))
  const missing = ['Before', 'After'].filter((k) => !found.has(k.toLowerCase()))
  if (!missing.length) return { status: 'pass', message: `UI files changed (${ui.length}); Before and After images found.` }
  const list = ui.slice(0, 10).join(', ') + (ui.length > 10 ? `, +${ui.length - 10} more` : '')
  return { status: 'fail', message: `UI files changed (${list}) but PR body lacks GitHub-hosted Before/After images (missing: ${missing.join(', ')}). Add a "Before" and "After" section with images uploaded to this PR, or a human may add label ${LABEL}.` }
}

async function githubJson(path, token) {
  const response = await fetch(`https://api.github.com${path}`, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' },
  })
  if (!response.ok) throw new Error(`GitHub API request failed (${response.status}) for ${path}`)
  return response.json()
}

async function githubPaginate(path, token, maxPages = Infinity) {
  const items = []
  for (let page = 1; page <= maxPages; page += 1) {
    const batch = await githubJson(`${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`, token)
    items.push(...batch)
    if (batch.length < 100) break
  }
  return items
}

export async function inspect({ token, repository, pullNumber }) {
  const [owner, repo] = repository.split('/')
  const base = `/repos/${owner}/${repo}`
  const pull = await githubJson(`${base}/pulls/${pullNumber}`, token)
  const files = await githubPaginate(`${base}/pulls/${pullNumber}/files`, token)
  const result = evaluate({ files: files.map((f) => f.filename), body: pull.body, labels: pull.labels.map((l) => l.name), owner, repo })
  if (result.status === 'skipped-label' || result.status === 'fail') return result

  const { failures } = await checkProofFreshness({
    images: findBeforeAfterImages(pull.body, owner, repo),
    headSha: pull.head.sha,
    pullNumber: pull.number,
    owner,
    repo,
    prFiles: files.map((f) => ({ filename: f.filename, sha: f.sha })),
    compare: async (from, to) => {
      const c = await githubJson(`${base}/compare/${from}...${to}`, token)
      return {
        status: c.status,
        files: (c.files ?? []).flatMap(({ filename, previous_filename }) =>
          previous_filename ? [filename, previous_filename] : [filename]
        ),
      }
    },
    // Most recent 200 PRs, any state.
    listOtherPullBodies: () => githubPaginate(`${base}/pulls?state=all&sort=created&direction=desc`, token, 2),
    getPinnedBlob: async (ref, path) => {
      const file = await githubJson(`${base}/contents/${path.split('/').map(encodeURIComponent).join('/')}?ref=${encodeURIComponent(ref)}`, token)
      if (file.type !== 'file' || !file.sha) throw new Error(`No file blob for ${path} at ${ref}`)
      return file.sha
    },
    getBaseTree: async () => (await githubJson(`${base}/git/trees/${pull.base.sha}?recursive=1`, token)).tree,
  })
  return failures.length ? { status: 'fail', message: failures.join('\n') } : result
}

const entry = process.argv[1] ? pathToFileURL(resolve(process.argv[1])).href : ''
if (entry === import.meta.url) {
  const { GITHUB_TOKEN: token, GITHUB_REPOSITORY: repository, PR_NUMBER } = process.env
  inspect({ token, repository, pullNumber: Number(PR_NUMBER) }).then(
    (result) => {
      if (result.status !== 'fail') return console.log(result.message)
      console.log(result.message.split('\n').map((m) => `::error::${m}`).join('\n'))
      process.exitCode = 1
    },
    (error) => {
      console.log(`::error::${error.message}`)
      process.exitCode = 1
    }
  )
}
