// 页面外壳：顶栏、侧边栏、正文、页脚。
//
// 文章正文是构建期渲染好的片段，这里只负责套壳与导航。

import { LANGS, LANG_HTML, LANG_NAMES, type Lang, t, pick } from './i18n'
import type { Nav } from './types'

export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

interface PageOptions {
  lang: Lang
  nav: Nav
  path: string
  title: string
  description?: string
  content: string
  /** 语言切换时指向的路径（不含语言前缀） */
  altPath?: string
  /** 面包屑 */
  crumbs?: Array<{ label: string; href?: string }>
}

export function renderPage(o: PageOptions): string {
  const { lang, nav, path } = o
  const canonical = `https://x-cmd.com/osiso${path === '/' ? '/' : path}`

  return `<!doctype html>
<html lang="${LANG_HTML[lang]}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(o.title)} · osiso</title>
<meta name="description" content="${esc(o.description || t(lang, 'tagline'))}">
<link rel="canonical" href="${esc(canonical)}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${LANG_HTML[l]}" href="${esc(altHref(lang, l, o.altPath ?? path, nav))}">`).join('\n')}
<link rel="alternate" hreflang="x-default" href="${esc(canonical)}">
<link rel="stylesheet" href="/osiso/style.css">
<link rel="icon" href="/osiso/favicon.svg" type="image/svg+xml">
</head>
<body>
<a class="skip" href="#main">${esc(t(lang, 'onThisPage'))}</a>
<header class="top">
  <div class="top-in">
    <a class="brand" href="/osiso/${lang === 'en' ? '' : lang + '/'}">
      <span class="mark" aria-hidden="true">◈</span>
      <span class="name">osiso</span>
    </a>
    <nav class="langs" aria-label="${esc(t(lang, 'languages'))}">
      ${LANGS.map((l) => {
        const href = altHref(lang, l, o.altPath ?? path, nav)
        return `<a href="${esc(href)}" hreflang="${LANG_HTML[l]}"${l === lang ? ' aria-current="true" class="on"' : ''}>${esc(LANG_NAMES[l])}</a>`
      }).join('')}
    </nav>
  </div>
</header>

<div class="wrap">
  ${renderSidebar(nav, lang, path)}
  <main id="main">
    ${o.crumbs?.length ? `<nav class="crumbs">${o.crumbs.map((c, i) => (c.href ? `<a href="${esc(c.href)}">${esc(c.label)}</a>` : `<span>${esc(c.label)}</span>`)).join('<span class="sep">/</span>')}</nav>` : ''}
    ${o.content}
  </main>
</div>

<footer class="foot">
  <p>${esc(t(lang, 'footerNote'))}</p>
  <p class="links">
    <a href="https://github.com/x-cmd/osiso">${esc(t(lang, 'sourceRepo'))}</a>
    <a href="https://github.com/osiso-dev/app">app</a>
    <a href="/osiso/llms.txt">llms.txt</a>
  </p>
</footer>
</body>
</html>`
}

/** 同一页面的另一种语言指向哪里 —— 该语言没有这一篇就退回该语言的首页 */
function altHref(current: Lang, target: Lang, path: string, nav: Nav): string {
  if (target === current) return `/osiso${path}`
  const segs = path.split('/').filter(Boolean)
  if (segs.length >= 2) {
    const [, articleId] = segs
    const sectionId = segs[0]
    const found = nav.sections.find((s) => s.id === sectionId)?.articles.find((a) => a.id === articleId)
    const entry = found?.langs[target]
    if (entry) return `/osiso${entry.url}`
  }
  return `/osiso${target === 'en' ? '' : '/' + target}/`
}

function renderSidebar(nav: Nav, lang: Lang, path: string): string {
  const items = nav.sections
    .map((section) => {
      const name = pick(section.names, lang) || section.id
      const arts = section.articles
        .map((a) => {
          const entry = a.langs[lang]
          if (!entry) return ''
          const on = path === entry.url || path.startsWith(entry.url) ? ' class="on"' : ''
          return `<li><a href="/osiso${entry.url}"${on}>${esc(entry.title)}</a></li>`
        })
        .join('')
      return `<li class="sec"><span class="secname">${esc(name)}</span><ul>${arts}</ul></li>`
    })
    .join('')

  return `<nav class="side" aria-label="sections">
  <a class="side-home${path === '/' ? ' on' : ''}" href="/osiso/${lang === 'en' ? '' : lang + '/'}">${esc(t(lang, 'home'))}</a>
  <a class="side-cat${path.startsWith('/images') ? ' on' : ''}" href="/osiso/images/">${esc(t(lang, 'catalog'))}</a>
  <ul class="secs">${items}</ul>
</nav>`
}
