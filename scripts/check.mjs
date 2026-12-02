#!/usr/bin/env node
// 站点自检。CI 必跑。
//
//   node scripts/check.mjs
//
// 查什么：
//   1. 每篇文章的三个语言都在
//   2. 每篇文章的交叉链接都指向真实存在的文件
//   3. 链接的语言后缀与所在文件的语言一致
//   4. 生成物（nav.json / 文章片段）与 docs/ 同步
//   5. 格式约定：一个 H1、无 front matter、代码块只用 sh/text

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DOCS = join(ROOT, 'docs')
const LANGS = ['en', 'cn', 'ja']

const problems = []
const fail = (m) => problems.push(m)

function walk(dir, out = []) {
  if (!existsSync(dir)) return out
  for (const name of readdirSync(dir).sort()) {
    const abs = join(dir, name)
    if (statSync(abs).isDirectory()) walk(abs, out)
    else out.push(abs)
  }
  return out
}

// ---- 1~3: 文章的语言、链接、格式 -------------------------------------------

const mdFiles = walk(DOCS).filter((f) => f.endsWith('.md'))
const byArticle = new Map()

for (const f of mdFiles) {
  const rel = relative(DOCS, f)
  const parts = rel.split('/')
  const lang = parts[parts.length - 1].replace(/\.md$/, '')
  const artDir = dirname(f)
  if (!byArticle.has(artDir)) byArticle.set(artDir, [])
  byArticle.get(artDir).push({ lang, file: f, rel })
}

for (const [artDir, entries] of byArticle) {
  const id = relative(DOCS, artDir)
  const langs = new Set(entries.map((e) => e.lang))

  for (const lang of LANGS) {
    if (!langs.has(lang)) fail(`${id}: 缺 ${lang}.md —— 三种语言要一起加`)
  }

  for (const { lang, file, rel } of entries) {
    const text = readFileSync(file, 'utf8')

    // front matter
    if (text.startsWith('---')) fail(`${rel}: 不该有 front matter`)

    // 标题：只有一个 H1
    const h1 = text.match(/^# .+$/gm) || []
    if (h1.length !== 1) fail(`${rel}: 应当恰好一个 H1，实际 ${h1.length} 个`)
    const others = text.match(/^#{2,6} .+$/gm) || []
    if (others.length) fail(`${rel}: 有 ${others.length} 个二级及以下标题，正文只用 H1`)

    // 代码块只用 sh / text
    for (const m of text.matchAll(/^```(\w*)/gm)) {
      const lang2 = m[1]
      if (lang2 && !['sh', 'text'].includes(lang2)) fail(`${rel}: 代码块语言 "${lang2}" 不允许（只允许 sh / text）`)
    }

    // 引用式提示不许有
    if (/^> /m.test(text)) fail(`${rel}: 不要用引用块做提示，改成 **加粗** 引导`)

    // 链接
    for (const m of text.matchAll(/\]\(([^)]+)\)/g)) {
      const href = m[1]
      if (/^(https?:|mailto:|#)/.test(href)) continue
      if (href.startsWith('/osiso/')) continue

      const m2 = href.match(/^(?:\.\.\/)+(.+)\/(\w+)\.md$/)
      if (!m2) {
        fail(`${rel}: 链接形状不对: ${href}（应为 ../../<段>/<篇>/<语言>.md）`)
        continue
      }
      const targetLang = m2[2]
      if (targetLang !== lang) fail(`${rel}: 链接 ${href} 的语言是 ${targetLang}，与本文件的 ${lang} 不一致`)
      const target = join(DOCS, m2[1], `${targetLang}.md`)
      if (!existsSync(target)) fail(`${rel}: 链接指向不存在的文件: ${href}`)
    }
  }
}

// ---- 4: 生成物是否最新 -----------------------------------------------------

{
  const { execFileSync } = await import('node:child_process')
  const navPath = join(ROOT, 'public/nav.json')
  const before = existsSync(navPath) ? readFileSync(navPath, 'utf8') : null
  execFileSync(process.execPath, [join(ROOT, 'scripts/build.mjs')], { cwd: ROOT })
  const now = readFileSync(navPath, 'utf8')
  if (before !== null && before !== now) fail('public/nav.json 与 docs/ 不同步 —— 跑 node scripts/build.mjs')
}

// ---- 报告 -------------------------------------------------------------------

for (const p of problems) console.error(`FAIL  ${p}`)
console.log(`\n${byArticle.size} 篇文章, ${mdFiles.length} 个语言文件, ${problems.length} 个问题`)
process.exit(problems.length ? 1 : 0)
