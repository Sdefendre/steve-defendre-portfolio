// @vitest-environment node
import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkProofFreshness, pinFromText, pinFromUrl } from './proof-freshness.mjs'
import { evaluate, findBeforeAfterImages, inspect } from './ui-screenshots.mjs'

const OWNER = 'Sdefendre'
const REPO = 'steve-defendre-portfolio'
const HEAD = 'a1b2c3d4e5f60718293a4b5c6d7e8f9012345678'
const OLD = '0f1e2d3c4b5a69788796a5b4c3d2e1f001234567'

// Real PR data captured from the GitHub API (base tree trimmed to image files).
const fixture = (n) =>
  JSON.parse(readFileSync(new URL(`./fixtures/pr-${n}.json`, import.meta.url), 'utf8'))

function check(body, options = {}) {
  return checkImages(findBeforeAfterImages(body, OWNER, REPO), options)
}

function checkImages(images, options) {
  return checkProofFreshness({
    images,
    headSha: options.headSha ?? HEAD,
    pullNumber: options.pullNumber ?? 900,
    owner: OWNER,
    repo: REPO,
    prFiles: options.prFiles ?? [],
    compare: async (base) => {
      const result = options.compare?.[base]
      if (!result) throw new Error('404')
      return result
    },
    listOtherPullBodies: async () => options.others ?? [],
    getPinnedBlob: async (ref, path) => options.pinnedBlobs?.[`${ref}:${path}`],
    getBaseTree: async () => options.tree ?? [],
  })
}

const blob = (sha, path) => `https://github.com/${OWNER}/${REPO}/blob/${sha}/${path}?raw=true`
const raw = (sha, path) => `https://raw.githubusercontent.com/${OWNER}/${REPO}/${sha}/${path}`
const attachment = (id) => `https://github.com/user-attachments/assets/${id}`

describe('pins', () => {
  it('reads SHAs from blob, raw and raw.githubusercontent paths, not branch names', () => {
    expect(pinFromUrl(`https://github.com/o/r/blob/${HEAD}/a.png?raw=true`)).toBe(HEAD)
    expect(pinFromUrl(`https://github.com/o/r/raw/${OLD}/a.png`)).toBe(OLD)
    expect(pinFromUrl(raw(OLD, 'a.png'))).toBe(OLD)
    expect(pinFromUrl(raw('main', 'a.png'))).toBeNull()
    expect(pinFromText('After @ a1b2c3d')).toBe('a1b2c3d')
    expect(pinFromText('After desktop')).toBeNull()
  })
})

describe('findBeforeAfterImages', () => {
  it('keeps a Before heading pin out of an After labeled by alt text', () => {
    const label = '### Before @ a1b2c3d'
    const body = `${label}\n![desktop](${attachment('aaa')})\n![After](${attachment('bbb')})`
    const [before, after] = findBeforeAfterImages(body, OWNER, REPO)
    expect(before.context).toContain(label)
    expect(after.context).not.toContain(label)
  })
})

describe('checkProofFreshness', () => {
  it('passes an After pinned at head, by URL, label or table header', async () => {
    expect((await check(`![Before](${attachment('aaa')})\n![After](${raw(HEAD, 'docs/qa/after.png')})`)).failures).toEqual([])
    expect((await check(`![Before](${attachment('aaa')})\nAfter @ a1b2c3d\n![desktop](${attachment('bbb')})`)).failures).toEqual([])
    const table = `| Before | After @ a1b2c3d |\n| --- | --- |\n| ![x](${attachment('aaa')}) | ![y](${attachment('bbb')}) |`
    expect((await check(table)).failures).toEqual([])
  })

  it('fails an After pinned to an older commit followed by code changes', async () => {
    const { failures } = await check(`![After](${raw(OLD, 'docs/qa/after.png')})`, {
      compare: { [OLD]: { status: 'ahead', files: ['docs/qa/after.png', 'public/project-previews/new.webp'] } },
    })
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain('pinned to 0f1e2d3 but head is a1b2c3d')
    expect(failures[0]).toContain('public/project-previews/new.webp')
    expect(failures[0]).toContain("Recapture the After screenshot at head a1b2c3d, upload it, and put the SHA in the label (e.g. 'After @ a1b2c3d')")
  })

  it('accepts an ancestor pin followed only by proof-file commits', async () => {
    const { failures } = await check(`![After](${raw(OLD, 'docs/qa/after.png')})`, {
      compare: { [OLD]: { status: 'ahead', files: ['docs/qa/after.png', 'docs/evidence/notes.md'] } },
    })
    expect(failures).toEqual([])
  })

  it('fails a pin that is not an ancestor of head, or unknown', async () => {
    const diverged = await check(`![After](${raw(OLD, 'a.png')})`, { compare: { [OLD]: { status: 'diverged', files: [] } } })
    expect(diverged.failures[0]).toContain('is not an ancestor of head')
    expect((await check(`![After](${raw(OLD, 'a.png')})`)).failures[0]).toContain('could not be compared with head')
  })

  it('fails an After with no pin', async () => {
    const { failures } = await check(`![Before](${attachment('aaa')})\n![After](${attachment('bbb')})`)
    expect(failures).toEqual([expect.stringContaining(`After image ${attachment('bbb')} is not pinned`)])
  })

  it('fails an image URL already used in another PR body', async () => {
    const { failures } = await check(`![Before](${attachment('aaa')})\n![After @ a1b2c3d](${attachment('bbb')})`, {
      others: [
        { number: 900, body: attachment('aaa') },
        { number: 812, body: `old proof ![After](${attachment('bbb')})` },
      ],
    })
    expect(failures).toEqual([expect.stringContaining(`Image ${attachment('bbb')} is recycled: it already appears in PR #812`)])
  })

  it('fails a committed image whose blob SHA matches a different file at base', async () => {
    const body = `![After](${raw(HEAD, 'docs/qa/pr-900/after.png')})`
    const { failures } = await check(body, {
      prFiles: [{ filename: 'docs/qa/pr-900/after.png', sha: 'feed' }],
      tree: [{ path: 'docs/qa/pr-850/after.png', sha: 'feed' }],
    })
    expect(failures).toEqual([expect.stringContaining('its content matches docs/qa/pr-850/after.png')])
    const fresh = await check(body, {
      prFiles: [{ filename: 'docs/qa/pr-900/after.png', sha: 'cafe' }],
      tree: [{ path: 'docs/qa/pr-850/after.png', sha: 'feed' }],
    })
    expect(fresh.failures).toEqual([])
  })

  it('matches image destinations without matching a shared filename suffix', async () => {
    const body = `![After](${raw(HEAD, 'after.png')})`
    const unrelated = { number: 812, body: `![After](${raw(HEAD, 'docs/evidence/pr-812/after.png')})` }
    expect((await check(body, { others: [unrelated] })).failures).toEqual([])
    const reused = { number: 813, body: `<img src="${raw(HEAD, 'after.png')}#proof" alt="Proof">` }
    expect((await check(body, { others: [unrelated, reused] })).failures).toEqual([expect.stringContaining('already appears in PR #813')])
  })

  it('checks the pinned blob when the head replaces an image already on base', async () => {
    const path = 'docs/qa/after.png'
    const { failures } = await check(`![After](${raw(OLD, path)})`, {
      compare: { [OLD]: { status: 'ahead', files: [path] } },
      pinnedBlobs: { [`${OLD}:${path}`]: 'original' },
      prFiles: [{ filename: path, sha: 'replacement' }],
      tree: [{ path, sha: 'original' }],
    })
    expect(failures).toEqual([expect.stringContaining(`its content matches ${path}`)])
  })

  it('fails a branch-ref repo image even with a text pin, and passes it SHA-pinned', async () => {
    const path = 'docs/qa/after.png'
    const prFiles = [{ filename: path, sha: 'cafe' }]
    const branch = await check(`![After @ a1b2c3d](${blob('main', path)})`, { prFiles })
    expect(branch.failures).toEqual([expect.stringContaining(`Image ${blob('main', path)} uses branch ref 'main' instead of a commit`)])
    expect(branch.failures[0]).toContain('Recapture the After screenshot at head a1b2c3d')
    const pinned = await check(`![After @ a1b2c3d](${blob(HEAD, path)})`, { prFiles })
    expect(pinned.failures).toEqual([])
  })

  it('accepts a Before at its own base path when the After replaces it', async () => {
    const path = 'docs/qa/page.png'
    const body = `![Before](${blob(OLD, path)})\n![After](${blob(HEAD, path)})`
    const { failures } = await check(body, {
      pinnedBlobs: { [`${OLD}:${path}`]: 'original' },
      prFiles: [{ filename: path, sha: 'replacement' }],
      tree: [{ path, sha: 'original' }],
    })
    expect(failures).toEqual([])
  })

  describe('Before at its own base path', () => {
    const path = 'docs/qa/before.png'
    const tree = [{ path, sha: 'original' }]
    const body = (url) => `![Before](${url})\n![After @ a1b2c3d](${attachment('bbb')})`
    const removed = { filename: path, status: 'removed', sha: 'original' }
    const renamed = { ...removed, status: 'renamed', previous_filename: path, filename: 'new.png' }

    describe.each([removed, renamed])('$status path', (file) => {
      it.each([blob(HEAD, path), path])('rejects %s at head', async (url) => {
        const images = [
          { kind: 'before', url },
          { kind: 'after', url: attachment('bbb'), context: ['After @ a1b2c3d'] },
        ]
        const { failures } = await checkImages(images, { prFiles: [file], tree })
        expect(failures).toEqual([expect.stringContaining('removed or renamed')])
        expect(failures[0]).toContain(url)
      })

      it('accepts the same path pinned to base', async () => {
        const { failures } = await check(body(blob(OLD, path)), {
          prFiles: [file],
          pinnedBlobs: { [`${OLD}:${path}`]: 'original' },
          tree,
        })
        expect(failures).toEqual([])
      })

      it('uses the new head blob when the path is added back', async () => {
        const prFiles = [file, { filename: path, status: 'added', sha: 'replacement' }]
        expect((await check(body(blob(HEAD, path)), { prFiles, tree })).failures).toEqual([])
      })
    })

    it('accepts an unchanged path pinned to head', async () => {
      expect((await check(body(blob(HEAD, path)), { tree })).failures).toEqual([])
    })
  })

  it.each([OLD, HEAD, null])('fails a Before copied from another path (ref %s)', async (ref) => {
    const path = 'docs/qa/page.png'
    // The portfolio parser only accepts hosted URLs. Exercise relative paths in the shared checker.
    const images = [
      { kind: 'before', url: ref ? blob(ref, path) : path },
      { kind: 'after', url: attachment('bbb'), context: ['After @ a1b2c3d'] },
    ]
    const { failures } = await checkImages(images, {
      pinnedBlobs: { [`${OLD}:${path}`]: 'original' },
      tree: [
        { path, sha: 'original' },
        { path: 'docs/qa/other.png', sha: 'original' },
      ],
    })
    expect(failures).toEqual([expect.stringContaining('its content matches docs/qa/other.png')])
  })

  it.each([false, true])(
    'rejects a deleted After when base moved the file (shared URL: %s)',
    async (shared) => {
      const path = 'page.png'
      const url = blob(HEAD, path)
      const before = shared ? url : attachment('aaa')
      const { failures } = await check(`![Before](${before})\n![After](${url})`, {
        prFiles: [{ filename: path, status: 'removed', sha: 'original' }],
        tree: [{ path: 'archived.png', sha: 'original' }],
      })
      expect(failures).toEqual([expect.stringContaining(`After image ${url}`)])
      expect(failures[0]).toContain('Recapture the After screenshot at head a1b2c3d')
    }
  )

  it('keeps the After rules when a Before shares its revision and path', async () => {
    const path = 'docs/qa/page.png'
    const tree = [{ path, sha: 'original' }]
    const same = blob(HEAD, path)
    const shared = await check(`![After](${same})\n![Before](${same})`, { tree })
    expect(shared.failures).toEqual([expect.stringContaining('it was not added by this PR')])
    const onMain = await check(`![After](${same})\n![Before](${blob('main', path)})`, {
      tree,
      pinnedBlobs: { [`main:${path}`]: 'original' },
    })
    expect(onMain.failures).toEqual([expect.stringContaining('it was not added by this PR')])
  })

  it('allows a unique branch-ref Before in a README PR, with or without a pinned After', async () => {
    const path = 'docs/qa/before.png'
    const before = `![Before](${blob('evidence', path)})`
    const options = {
      prFiles: [{ filename: 'README.md', sha: 'updated' }],
      pinnedBlobs: { [`evidence:${path}`]: 'unique' },
      tree: [{ path: 'docs/qa/other.png', sha: 'original' }],
    }
    expect((await check(before, options)).failures).toEqual([])
    const body = `${before}\n![After @ a1b2c3d](${attachment('bbb')})`
    expect((await check(body, options)).failures).toEqual([])
  })

  it.each(['evidence', 'codex/fix-x'])('rejects a copied Before on %s', async (ref) => {
    const path = 'docs/qa/pr-900/before.png'
    const body = `![Before](${blob(ref, path)})\n![After @ a1b2c3d](${attachment('bbb')})`
    const { failures } = await check(body, {
      pinnedBlobs: { [`${ref}:${path}`]: 'copy' },
      tree: [{ path: 'docs/qa/pr-850/after.png', sha: 'copy' }],
    })
    expect(failures).toEqual([
      expect.stringContaining('its content matches docs/qa/pr-850/after.png'),
    ])
  })

  it('checks the main Before independently of a replacement at head', async () => {
    const path = 'docs/qa/page.png'
    const body = `![Before](${blob('main', path)})\n![After @ a1b2c3d](${attachment('bbb')})`
    const options = {
      prFiles: [{ filename: path, sha: 'replacement' }],
      pinnedBlobs: { [`main:${path}`]: 'original' },
    }
    const other = 'docs/qa/other.png'
    const fresh = await check(body, {
      ...options,
      tree: [
        { path, sha: 'original' },
        { path: other, sha: 'replacement' },
      ],
    })
    expect(fresh.failures).toEqual([])
    const copy = await check(body, { ...options, tree: [{ path: other, sha: 'original' }] })
    expect(copy.failures).toEqual([expect.stringContaining(`its content matches ${other}`)])
  })

  it('ignores a missing Before on a README-only PR without an After', async () => {
    const before = `![Before](${blob('feature/one', 'docs/qa/before.png')})`
    expect((await check(before, { prFiles: [{ filename: 'README.md' }] })).failures).toEqual([])
  })

  it('requires a resolvable Before on a slash-named branch alongside a pinned After', async () => {
    const path = 'docs/qa/before.png'
    const url = blob('feature/one', path)
    const body = `![Before](${url})\n![After @ a1b2c3d](${attachment('bbb')})`
    const missing = await check(body)
    expect(missing.failures).toEqual([
      expect.stringContaining(`Could not resolve Before image ${url}`),
    ])
    expect(missing.failures[0]).toContain('use a commit-pinned URL')
    const resolved = await check(body, { pinnedBlobs: { [`feature/one:${path}`]: 'unique' } })
    expect(resolved.failures).toEqual([])
  })

  it.each([
    `https://github.com/${OWNER}/${REPO}/raw/refs/heads/main`,
    `https://raw.githubusercontent.com/${OWNER}/${REPO}/refs/heads/main`,
  ])('uses the resolved path for a same-path Before at %s', async (prefix) => {
    const path = 'docs/qa/before.png'
    const body = `![Before](${prefix}/${path})\n![After @ a1b2c3d](${attachment('bbb')})`
    const { failures } = await check(body, {
      pinnedBlobs: { [`refs/heads/main:${path}`]: 'original' },
      tree: [{ path, sha: 'original' }],
    })
    expect(failures).toEqual([])
  })

  it('skips rejected branch Afters when another After has a valid pin', async () => {
    const path = 'docs/qa/after.png'
    const body = `![After](${blob('main', path)})\n![After @ a1b2c3d](${attachment('bbb')})`
    const { failures } = await check(body, { tree: [{ path, sha: 'original' }] })
    expect(failures).toEqual([expect.stringContaining("uses branch ref 'main'")])
  })

  it('does not let an unpinned After borrow a Before label pin', async () => {
    const body = `### Before @ a1b2c3d\n![desktop](${attachment('aaa')})\n![After](${attachment('bbb')})`
    expect((await check(body)).failures).toEqual([
      expect.stringContaining(`After image ${attachment('bbb')} is not pinned`),
    ])
  })

  it('does not let an After borrow a Before table header pin', async () => {
    const body = `| Before @ a1b2c3d |\n| --- |\n| ![Before](${attachment('aaa')}) ![After](${attachment('bbb')}) |`
    expect((await check(body)).failures).toEqual([
      expect.stringContaining(`After image ${attachment('bbb')} is not pinned`),
    ])
  })

  it('accepts an After pinned by a table header without a kind', async () => {
    const body = `| Desktop @ a1b2c3d |\n| --- |\n| ![After](${attachment('bbb')}) |`
    expect((await check(body)).failures).toEqual([])
  })

  it('ignores PRs without proof images', async () => {
    expect((await check('No UI here.')).failures).toEqual([])
  })

  it('keeps failing UI PRs that lack Before/After', () => {
    const result = evaluate({ files: ['src/app/page.tsx'], body: `![After @ a1b2c3d](${attachment('bbb')})`, labels: [], owner: OWNER, repo: REPO })
    expect(result.status).toBe('fail')
    expect(result.message).toContain('missing: Before')
  })
})

describe('inspect', () => {
  afterEach(() => vi.unstubAllGlobals())

  function inspectBody(body, files = [], tree = []) {
    vi.stubGlobal('fetch', async (url) => {
      const { pathname, searchParams } = new URL(url)
      if (pathname.endsWith('/pulls/900')) {
        return Response.json({
          number: 900,
          body,
          head: { sha: 'a1b2c3d' },
          base: { sha: '1234567' },
          labels: [],
        })
      }
      if (pathname.endsWith('/pulls/900/files'))
        return Response.json([{ filename: 'src/app/page.tsx' }, ...files])
      if (pathname.endsWith('/pulls')) return Response.json([])
      if (pathname.endsWith('/git/trees/1234567')) return Response.json({ tree })
      if (pathname.endsWith('/compare/0f1e2d3...a1b2c3d')) {
        return Response.json({
          status: 'ahead',
          files: [
            {
              status: 'renamed',
              filename: 'docs/evidence/old-page.tsx',
              previous_filename: 'src/app/page.tsx',
            },
          ],
        })
      }
      if (pathname.endsWith('/contents/docs/qa/before.png') && searchParams.get('ref') === 't3/x')
        return Response.json({ type: 'file', sha: 'unique' })
      if (pathname.includes('/contents/')) return new Response(null, { status: 404 })
      throw new Error(`Unexpected request for ${pathname}`)
    })
    return inspect({
      token: 'unused',
      repository: `${OWNER}/${REPO}`,
      pullNumber: 900,
    })
  }

  it('preserves removed paths and rename sources in pull request files', async () => {
    const files = [
      { filename: 'new.png', previous_filename: 'old.png', status: 'renamed', sha: 'abc' },
      { filename: 'deleted.png', status: 'removed', sha: 'def' },
    ]
    const tree = [{ path: 'old.png', sha: 'abc' }, { path: 'deleted.png', sha: 'def' }]
    const before = tree.map(({ path }) => `![Before](${blob('a1b2c3d', path)})`).join('\n')
    const result = await inspectBody(`${before}\n![After @ a1b2c3d](${attachment('bbb')})`, files, tree)
    expect(result.status).toBe('fail')
    for (const { path } of tree) {
      expect(result.message).toContain(`points at ${path}, which this PR removed or renamed`)
    }
  })

  it('rejects a head-pinned After at the old path of a renamed proof', async () => {
    const url = blob('a1b2c3d', 'page.png')
    const result = await inspectBody(
      `![Before](${attachment('aaa')})\n![After](${url})`,
      [{ filename: 'new.png', previous_filename: 'page.png', status: 'renamed', sha: 'original' }]
    )
    expect(result.status).toBe('fail')
    expect(result.message).toContain('removed or renamed')
  })

  it('tries a longer Before ref after a 404 from the first split', async () => {
    const result = await inspectBody(
      `![Before](${blob('t3/x', 'docs/qa/before.png')})\n![After @ a1b2c3d](${attachment('bbb')})`
    )
    expect(result.status).toBe('pass')
  })

  it('reports the missing Before URL, lookup error and commit-pin hint', async () => {
    const url = blob('missing', 'docs/qa/before.png')
    const result = await inspectBody(`![Before](${url})\n![After @ a1b2c3d](${attachment('bbb')})`)
    expect(result.status).toBe('fail')
    expect(result.message).toContain(`Could not resolve Before image ${url}`)
    expect(result.message).toContain('404')
    expect(result.message).toContain('use a commit-pinned URL')
  })

  it('rejects an older pin when a rename moves code into a proof directory', async () => {
    const result = await inspectBody(
      `![Before](${attachment('aaa')})\n![After @ 0f1e2d3](${attachment('bbb')})`
    )
    expect(result.status).toBe('fail')
    expect(result.message).toContain('has code changes after it (src/app/page.tsx)')
  })
})

describe('real PR fixtures', () => {
  const checkFixture = (pr, body = pr.body) =>
    check(body, {
      headSha: pr.headSha,
      pullNumber: pr.number,
      compare: pr.compare,
      prFiles: pr.prFiles,
      // Unchanged paths have the same blob at the pin and at head.
      pinnedBlobs: Object.fromEntries(
        Object.entries(pr.compare).flatMap(([pin, diff]) =>
          pr.prFiles
            .filter(({ filename }) => !diff.files.includes(filename))
            .map(({ filename, sha }) => [`${pin}:${filename}`, sha])
        )
      ),
      tree: pr.baseTreeImages,
    })

  it('fails #122: After pinned to 4bb4fec, app code changed before head 3b5c125', async () => {
    const pr = fixture(122)
    expect(evaluate({ files: pr.files, body: pr.body, labels: [], owner: OWNER, repo: REPO }).status).toBe('pass')
    const { failures } = await checkFixture(pr)
    expect(failures).toHaveLength(1)
    expect(failures[0]).toContain('after-pr122-contact-overflow-1280.png is stale: pinned to 4bb4fec but head is 3b5c125')
    expect(failures[0]).toContain('has code changes after it (')
  })

  it('passes #122 rebuilt with its After pinned at its real head', async () => {
    const pr = fixture(122)
    const body = pr.body.split('4bb4fec7fedd1849b3a96065435715e0ea16ad38').join(pr.headSha)
    expect((await checkFixture(pr, body)).failures).toEqual([])
  })

  it('passes #170: After pinned at its real head e244110', async () => {
    const pr = fixture(170)
    expect(evaluate({ files: pr.files, body: pr.body, labels: [], owner: OWNER, repo: REPO }).status).toBe('pass')
    expect((await checkFixture(pr)).failures).toEqual([])
  })
})
