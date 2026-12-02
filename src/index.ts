// osiso 站点 —— 独立 Worker。
//
// 路由（剥掉 /osiso 前缀之后）：
//   /                          首页
//   /<段>/<篇>/                文章
//   /<段>/<篇>/<语言>.md       301 到干净 URL
//   /images/                   镜像目录
//   /images/<发行版>/           单个发行版
//   其它                        落到静态资源（style.css、docs/**、llms.txt…）

import { renderPage, esc } from './layout'
import { DEFAULT_LANG, LANGS, type Lang, resolveLang, t, pick, langUrl } from './i18n'
import { getCatalog, groupByDistro, formatSize, type Catalog, type CatalogRelease } from './catalog'
import type { Env, Nav } from './types'

const MOUNT = '/osiso'

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url)
    const mounted = url.pathname === MOUNT ? '/' : url.pathname.startsWith(MOUNT + '/') ? url.pathname.slice(MOUNT.length) || '/' : url.pathname

    const { lang, rest } = resolveLang(mounted, url.hostname)
    const path = rest === '' ? '/' : rest

    try {
      return await route(request, env, ctx, lang, path, mounted, url)
    } catch (e) {
      return new Response(`Internal error: ${(e as Error).message}\n`, { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } })
    }
  },
}

async function route(request: Request, env: Env, ctx: ExecutionContext, lang: Lang, path: string, mounted: string, url: URL): Promise<Response> {
  // 英文不写语言前缀 —— /en/… 301 到无前缀的版本
  if (path.startsWith('/en/') || path === '/en') {
    return Response.redirect(new URL(MOUNT + path.replace(/^\/en/, '') || MOUNT + '/', url).toString(), 301)
  }

  const nav = await loadNav(env)

  // ---- 首页 ----
  if (path === '/' || path === '') {
    return home(nav, lang)
  }

  // ---- 镜像目录 ----
  if (path === '/images' || path === '/images/') {
    return catalogPage(env, ctx, nav, lang, null)
  }
  if (path.startsWith('/images/')) {
    const distro = decodeURIComponent(path.slice('/images/'.length).replace(/\/+$/, ''))
    return catalogPage(env, ctx, nav, lang, distro)
  }

  // ---- 文章 ----
  const segs = path.split('/').filter(Boolean)
  if (segs.length >= 2) {
    const sectionId = segs[0]
    const articleId = segs[1]

    // 旧式的 /<段>/<篇>/<语言>.md —— 301 到干净 URL
    if (segs.length === 3 && /\.(en|cn|ja)\.md$/.test(segs[2])) {
      const target = `/${segs[0]}/${segs[1]}/${segs[2].slice(0, -3)}/`
      return Response.redirect(new URL(MOUNT + target, url).toString(), 301)
    }

    const article = nav.sections.find((s) => s.id === sectionId)?.articles.find((a) => a.id === articleId)
    if (article) {
      const entry = article.langs[lang]
      if (!entry) {
        // 这个语言没有这一篇 —— 退回该语言的对应页（若有），否则首页
        const any = Object.values(article.langs)[0]
        return Response.redirect(new URL(MOUNT + any.url, url).toString(), 302)
      }
      const body = await fetchFragment(env, entry.path)
      if (body == null) return notFound(nav, lang)
      // 片段里剥掉了 markdown 的 H1，页面外壳要把它显示出来
      const htmlBody = `<h1 class="title">${esc(entry.title)}</h1>\n${body}`
      const sectionName = pick(nav.sections.find((s) => s.id === sectionId)?.names, lang) || sectionId
      return html(
        renderPage({
          lang,
          nav,
          path: entry.url,
          title: entry.title,
          description: entry.title,
          content: htmlBody,
          altPath: entry.url,
          crumbs: [
            { label: t(lang, 'overview'), href: `/osiso/${lang === 'en' ? '' : lang + '/'}` },
            { label: sectionName },
            { label: entry.title },
          ],
        }),
        lang,
      )
    }
  }

  // ---- 静态资源 ----
  // 静态资源挂在站点根（/style.css），不是 /osiso/style.css —— 取的时候要剥掉挂载前缀
  const assetUrl = new URL(url)
  assetUrl.pathname = mounted
  const asset = await env.ASSETS.fetch(new Request(assetUrl.toString(), request))
  if (asset.status !== 404) return asset

  return notFound(nav, lang)
}

// ---- 首页 ------------------------------------------------------------------

function home(nav: Nav, lang: Lang): Response {
  const cards = nav.sections
    .map((section) => {
      const name = pick(section.names, lang) || section.id
      const items = section.articles
        .map((a) => {
          const e = a.langs[lang]
          if (!e) return ''
          return `<li><a href="/osiso${e.url}">${esc(e.title)}</a></li>`
        })
        .join('')
      return `<section class="card"><h2>${esc(name)}</h2><ul>${items}</ul></section>`
    })
    .join('')

  const content = `
<div class="hero">
  <h1>osiso</h1>
  <p class="lede">${esc(t(lang, 'tagline'))}</p>
  <p class="cta"><a class="btn" href="/osiso/images/">${esc(t(lang, 'catalog'))} →</a></p>
</div>
<div class="cards">${cards}</div>
`
  return html(renderPage({ lang, nav, path: '/', title: 'osiso', description: t(lang, 'tagline'), content, altPath: '/' }), lang)
}

// ---- 镜像目录 --------------------------------------------------------------

async function catalogPage(env: Env, ctx: ExecutionContext, nav: Nav, lang: Lang, distro: string | null): Promise<Response> {
  const catalog = await getCatalog(ctx, env)
  if (!catalog) {
    const content = `<div class="hero"><h1>${esc(t(lang, 'catalog'))}</h1><p class="lede">${esc(t(lang, 'notFoundBody'))}</p></div>`
    return html(renderPage({ lang, nav, path: '/images/', title: t(lang, 'catalog'), content, altPath: '/images/' }), lang)
  }

  const groups = groupByDistro(catalog)
  const wanted = distro ? groups.get(distro) : null

  let content: string
  if (distro && !wanted) {
    return notFound(nav, lang)
  }

  if (wanted) {
    content = `
<div class="hero small">
  <h1>${esc(pick(wanted[0].name, lang) || distro!)}</h1>
  <p class="lede">${esc(t(lang, 'catalogIntro'))}</p>
</div>
${wanted.map((r) => releaseCard(r, lang)).join('')}
<p class="back"><a href="/osiso/images/">← ${esc(t(lang, 'allReleases'))}</a></p>
`
  } else {
    const sections = [...groups.entries()]
      .map(([name, releases]) => {
        const first = releases[0]
        const title = pick(first.name, lang) || name
        return `<section class="card cat"><h2>${esc(title)}</h2>
<p class="muted">${releases.length} ${esc(t(lang, 'releases'))} · ${esc(first.homepage || '')}</p>
<ul>${releases
          .map((r) => {
            const n = pick(r.name, lang) || r.id
            return `<li><a href="/osiso/images/${esc(r.distro)}/">${esc(n)}</a></li>`
          })
          .join('')}</ul></section>`
      })
      .join('')

    content = `
<div class="hero small">
  <h1>${esc(t(lang, 'catalog'))}</h1>
  <p class="lede">${esc(t(lang, 'catalogIntro'))}</p>
</div>
<div class="cards">${sections}</div>
<p class="muted note">${esc(t(lang, 'catalogNote'))}</p>
`
  }

  return html(
    renderPage({
      lang,
      nav,
      path: distro ? `/images/${distro}/` : '/images/',
      title: distro ? distro : t(lang, 'catalog'),
      description: t(lang, 'catalogIntro'),
      content,
      altPath: distro ? `/images/${distro}/` : '/images/',
    }),
    lang,
  )
}

function releaseCard(r: CatalogRelease, lang: Lang): string {
  const rows = r.files
    .map((f) => {
      const cn = r.sources.find((s) => s.id === r['cn-default'])
      const off = r.sources.find((s) => s.id === r.default)
      const cnUrl = cn ? f.urls[cn.id] : f['url-cn']
      const offUrl = off ? f.urls[off.id] : f.url
      const name = pick(f.name, lang) || f.id
      const arch = (f.arch || []).join(', ')
      return `<tr>
<td><span class="fname">${esc(name)}</span><span class="fver">${esc(f.version || '')}</span></td>
<td class="arch">${esc(arch)}</td>
<td class="size">${esc(formatSize(f.size))}</td>
<td class="sum"><code title="${esc(f.sha256 || '')}">${esc((f.sha256 || '').slice(0, 16))}…</code></td>
<td class="links">
${offUrl ? `<a class="dl" href="${esc(offUrl)}" rel="nofollow">${esc(t(lang, 'official'))}</a>` : ''}
${cnUrl ? `<a class="dl cn" href="${esc(cnUrl)}" rel="nofollow">${esc(t(lang, 'china'))}</a>` : ''}
</td>
</tr>`
    })
    .join('')

  const meta = [
    r.released ? `${esc(t(lang, 'version'))}: ${esc(r.release)}` : '',
    r.eol ? `EOL: ${esc(r.eol)}` : '',
    (r.arch || []).length ? `${esc(t(lang, 'architecture'))}: ${esc((r.arch || []).join(', '))}` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return `<section class="release">
<h3>${esc(pick(r.name, lang) || r.id)}</h3>
<p class="muted">${meta}</p>
<table class="files">
<thead><tr><th>${esc(t(lang, 'download'))}</th><th>${esc(t(lang, 'architecture'))}</th><th>${esc(t(lang, 'size'))}</th><th>${esc(t(lang, 'sha256'))}</th><th>${esc(t(lang, 'mirror'))}</th></tr></thead>
<tbody>${rows}</tbody>
</table>
${r.note ? `<p class="muted">${esc(r.note)}</p>` : ''}
</section>`
}

// ---- 杂项 ------------------------------------------------------------------

async function loadNav(env: Env): Promise<Nav> {
  const res = await env.ASSETS.fetch(new Request('https://x-cmd.com/nav.json'))
  return (await res.json()) as Nav
}

async function fetchFragment(env: Env, path: string): Promise<string | null> {
  const res = await env.ASSETS.fetch(new Request(`https://x-cmd.com/${path}`))
  if (!res.ok) return null
  return res.text()
}

function notFound(nav: Nav, lang: Lang): Response {
  const content = `
<div class="hero small">
  <h1>404</h1>
  <p class="lede">${esc(t(lang, 'notFoundBody'))}</p>
  <p class="cta"><a class="btn" href="/osiso/${lang === 'en' ? '' : lang + '/'}">${esc(t(lang, 'backHome'))}</a></p>
</div>`
  return html(renderPage({ lang, nav, path: '/404', title: t(lang, 'notFound'), content, altPath: '/' }), lang, 404)
}

function html(body: string, lang: Lang, status = 200): Response {
  return new Response(body, {
    status,
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=300',
      'x-content-type-options': 'nosniff',
      'content-language': lang,
    },
  })
}
