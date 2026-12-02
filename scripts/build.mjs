#!/usr/bin/env node
// 构建站点：docs/ → public/
//
//   public/nav.json        目录树（Worker 用它画侧边栏）
//   public/a/<段>/<篇>/<语言>.html   文章正文片段（Worker 套上页面外壳）
//   public/docs/**         原始 markdown（可以直接下载，给人和 LLM 读）
//   public/catalog.json    镜像目录的兜底副本（Worker 优先实时取）
//   public/llms.txt        给 LLM 看的站点说明
//   public/sitemap.xml     站点地图
//
// 文章的 markdown 在这里渲染成 HTML，Worker 只做路由与外壳 —
// 边缘上不装 markdown 解析器，页面更快、Worker 更小。

import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync, rmSync, existsSync, copyFileSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { marked } from 'marked'
import { parse as parseYaml } from 'yaml'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DOCS = join(ROOT, 'docs')
const PUBLIC = join(ROOT, 'public')

const LANGS = ['en', 'cn', 'ja']
const SITE = 'https://x-cmd.com/osiso'

const SECTION_DESC = {
  '1-overview': 'What a system image is, and the whole workflow from a downloaded file to a bootable stick.',
  '2-write-an-image': 'ISO 9660 and hybrid layouts, the tools, and what to do when the stick does not boot.',
  '3-install-a-system': 'Getting the machine to boot from USB, and partitioning and installing.',
}

/** 从 URL 里猜出 hreflang */
function hrefLang(href) {
  if (href.includes('/cn/')) return 'zh-Hans'
  if (href.includes('/ja/')) return 'ja'
  return 'en'
}

marked.setOptions({ gfm: true, breaks: false })

// ---- 小工具 ----------------------------------------------------------------

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir).sort()) {
    const abs = join(dir, name)
    if (statSync(abs).isDirectory()) walk(abs, out)
    else out.push(abs)
  }
  return out
}

function ensureDir(dir) { mkdirSync(dir, { recursive: true }) }

/** markdown 里的链接写的是 `../../<段>/<篇>/<语言>.md`（文件系统路径），
 *  站点上要用干净 URL：`../../<段>/<篇>/<语言>/`。 */
function rewriteLinks(html) {
  return html.replace(/href="([^"]*?)\/(en|cn|ja)\.md"/g, 'href="$1/$2/"')
}

/** 取第一行 H1 的文字 */
function titleOf(md) {
  const m = md.match(/^#\s+(.+)$/m)
  return m ? m[1].trim() : ''
}

/** 从正文里剥掉 H1（页面外壳已经有标题了） */
function stripH1(md) {
  return md.replace(/^#\s+.+\n+/, '')
}

// ---- 侧边栏配置 ------------------------------------------------------------

function readSidebar(sectionDir) {
  const p = join(sectionDir, '_sidebar.yml')
  if (!existsSync(p)) return { icon: 'i-lucide:file-text', names: {} }
  const doc = parseYaml(readFileSync(p, 'utf8')) || {}
  return { icon: doc['<icon>'] || 'i-lucide:file-text', names: doc['<text>'] || {} }
}

// ---- FAQ -------------------------------------------------------------------

function renderFaq(faqPath, lang) {
  if (!existsSync(faqPath)) return ''
  const doc = parseYaml(readFileSync(faqPath, 'utf8')) || {}
  const groups = doc.data || []
  const pick = (obj) => (obj && (obj[lang] || obj.en || obj.cn || obj.ja)) || ''
  const parts = ['<section class="faq">', `<h2 id="faq">${lang === 'cn' ? '常见问题' : lang === 'ja' ? 'よくある質問' : 'FAQ'}</h2>`]
  for (const group of groups) {
    const label = pick(group.name)
    if (label) parts.push(`<h3>${escapeHtml(label)}</h3>`)
    for (const qa of group.qa || []) {
      const question = pick(qa.question)
      const answer = pick(qa.answer)
      if (!question) continue
      parts.push(
        `<div class="qa" id="${escapeHtml(qa.id || '')}">`,
        `<p class="q">${escapeHtml(question)}</p>`,
        `<div class="a">${marked.parse(answer)}</div>`,
        '</div>',
      )
    }
  }
  parts.push('</section>')
  return parts.join('\n')
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
}

// ---- 构建 ------------------------------------------------------------------

// 清掉上一轮的产物（保留手写的 style.css / 404.html）
for (const dir of ['a', 'docs']) rmSync(join(PUBLIC, dir), { recursive: true, force: true })

const files = walk(DOCS)
// 段目录 = docs/ 的直接子目录（文章目录不算）
const sectionDirs = readdirSync(DOCS)
  .filter((n) => statSync(join(DOCS, n)).isDirectory())
  .sort()
  .map((n) => join(DOCS, n))

const nav = { sections: [] }
const articles = [] // { section, id, langs: {lang: {title, url}} }

for (const sectionDir of sectionDirs) {
  const sectionId = relative(DOCS, sectionDir)
  const sidebar = readSidebar(sectionDir)

  const articleDirs = readdirSync(sectionDir)
    .filter((n) => statSync(join(sectionDir, n)).isDirectory())
    .sort()

  const section = { id: sectionId, icon: sidebar.icon, names: sidebar.names, articles: [] }

  for (const articleId of articleDirs) {
    const artDir = join(sectionDir, articleId)
    const entry = { id: articleId, langs: {} }

    for (const lang of LANGS) {
      const mdPath = join(artDir, `${lang}.md`)
      if (!existsSync(mdPath)) continue
      const md = readFileSync(mdPath, 'utf8')
      const title = titleOf(md)
      const body = marked.parse(stripH1(md))
      const faq = renderFaq(join(artDir, 'faq.yml'), lang)
      const html = rewriteLinks(`<article class="prose">\n${body}\n</article>\n${faq}`)

      const outDir = join(PUBLIC, 'a', sectionId, articleId)
      ensureDir(outDir)
      writeFileSync(join(outDir, `${lang}.html`), html)

      entry.langs[lang] = {
        title,
        url: `/${lang === 'en' ? '' : lang + '/'}${sectionId}/${articleId}/`,
        path: `a/${sectionId}/${articleId}/${lang}.html`,
      }
    }

    if (Object.keys(entry.langs).length) {
      section.articles.push(entry)
      articles.push({ section: sectionId, id: articleId, langs: entry.langs })
    }
  }

  nav.sections.push(section)
}

ensureDir(PUBLIC)
writeFileSync(join(PUBLIC, 'nav.json'), JSON.stringify(nav, null, 2) + '\n')

// 原始 markdown 也发布出去 —— 人和 LLM 都能直接读
ensureDir(join(PUBLIC, 'docs'))
for (const f of files) {
  const out = join(PUBLIC, 'docs', relative(DOCS, f))
  ensureDir(dirname(out))
  copyFileSync(f, out)
}

// 镜像目录的兜底副本 —— Worker 优先实时取数据仓，取不到就用这份
const CATALOG_URL = 'https://raw.githubusercontent.com/x-cmd/osiso/main/catalog.json'
try {
  const res = await fetch(CATALOG_URL, { headers: { 'user-agent': 'osiso-site-build' } })
  if (!res.ok) throw new Error(String(res.status))
  const body = await res.text()
  JSON.parse(body) // 校验一下，别把坏数据写进去
  writeFileSync(join(PUBLIC, 'catalog.json'), body)
  console.log('catalog.json: 已取自数据仓')
} catch (e) {
  console.warn(`catalog.json: 取不到数据仓 (${e.message}) —— 沿用旧副本`)
}

// llms.txt —— 给 LLM 看的站点说明
const llms = [
  '# osiso',
  '',
  '> How to write a system image to a USB stick, and how to install a system from one.',
  '> Every page exists in English, Simplified Chinese and Japanese.',
  '',
  '## What is here',
  '',
  '| Section | What it covers |',
  '| --- | --- |',
  ...nav.sections.map((s) => {
    const title = s.names?.en || s.id
    const desc = SECTION_DESC[s.id] || ''
    return `| ${title} | ${desc} |`
  }),
  '',
  '## The pages',
  '',
]
for (const s of nav.sections) {
  llms.push(`### ${s.names?.en || s.id}`, '')
  for (const a of s.articles) {
    const l = a.langs.en || a.langs.cn || a.langs.ja
    llms.push(`- [${l.title}](${SITE}${l.url})`)
  }
  llms.push('')
}
llms.push('## The image catalog', '')
llms.push(`- [All images](${SITE}/images/) — releases, architectures, checksums and mirrors (including China-region mirrors).`)
llms.push('')
llms.push('## Machine-readable', '')
llms.push(`- [llms.txt](${SITE}/llms.txt) — this file`)
llms.push(`- [sitemap.xml](${SITE}/sitemap.xml)`)
llms.push(`- [catalog.json](${SITE}/catalog.json) — the image catalog as data`)
llms.push('')
writeFileSync(join(PUBLIC, 'llms.txt'), llms.join('\n'))

// sitemap.xml
const urls = [
  { loc: `${SITE}/`, priority: '1.0' },
  { loc: `${SITE}/images/`, priority: '0.9' },
]
for (const s of nav.sections) {
  for (const a of s.articles) {
    for (const lang of LANGS) {
      const l = a.langs[lang]
      if (!l) continue
      urls.push({
        loc: SITE + l.url,
        priority: '0.7',
        alternates: Object.values(a.langs).map((x) => SITE + x.url),
      })
    }
  }
}
const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
  ...urls.map((u) => {
    const alts = (u.alternates || []).map((href) => `    <xhtml:link rel="alternate" hreflang="${hrefLang(href)}" href="${href}"/>`).join('\n')
    return `  <url>\n    <loc>${u.loc}</loc>\n${alts ? alts + '\n' : ''}    <priority>${u.priority}</priority>\n  </url>`
  }),
  '</urlset>',
  '',
].join('\n')
writeFileSync(join(PUBLIC, 'sitemap.xml'), sitemap)

console.log(`nav.json: ${nav.sections.length} 段, ${articles.length} 篇`)
console.log(`文章片段: ${articles.reduce((n, a) => n + Object.keys(a.langs).length, 0)} 个`)
console.log(`原始 markdown: ${files.length} 个文件`)
