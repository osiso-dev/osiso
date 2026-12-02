# Contributing to the osiso site

Articles, in three languages, published at <https://x-cmd.com/osiso/>.

## Adding an article

```sh
mkdir -p docs/2-write-an-image/04-something
$EDITOR docs/2-write-an-image/04-something/en.md
$EDITOR docs/2-write-an-image/04-something/cn.md
$EDITOR docs/2-write-an-image/04-something/ja.md
```

**All three languages in one pull request.** The language switcher and the
sitemap are built from the files that exist; a page that exists only in English
is a 404 in the other two.

## The format

The renderer depends on these rules. `npm run check` enforces them.

1. **No front matter.** The file starts with `# ` and the title.
2. **Exactly one `#` heading.** No `##`, no `###`. The build puts the title in
   the page and strips it from the body.
3. **The language is the filename** — `en.md`, `cn.md`, `ja.md`. Nothing inside
   the file marks it.
4. **Code fences** may only be ```` ```sh ```` or ```` ```text ````.
5. **Tables** are plain GFM pipes, placed near the end of the article.
6. **Callouts are bold lead-ins** in a normal paragraph — `**Judgment**:`,
   `**Takeaway.**`. No blockquotes, no `> [!NOTE]`.
7. **Cross-links** look like `[→ Label](../../<section>/<article>/<lang>.md)`:
   always `../../`, always the full path from `docs/`, and the language suffix
   always matches the file you are writing. The build rewrites `.md` to the
   clean site URL.
8. **The last line** is a closing note. Label it `**Data**:` in English,
   `**数据**：` in Chinese, `**データ**：` in Japanese — or use `**Note**:`,
   `**注**：`, `**注**：` when there is no dataset.

Only these link targets are allowed:

```
../../1-overview/01-what-is-a-system-image/{en,cn,ja}.md
../../1-overview/02-how-to-write-an-image/{en,cn,ja}.md
../../2-write-an-image/01-iso-and-hybrid/{en,cn,ja}.md
../../2-write-an-image/02-the-tools/{en,cn,ja}.md
../../2-write-an-image/03-when-it-does-not-boot/{en,cn,ja}.md
../../3-install-a-system/01-boot-from-usb/{en,cn,ja}.md
../../3-install-a-system/02-partition-and-install/{en,cn,ja}.md
```

Plus the site-relative catalog link, `/osiso/images/`.

## Sections

A section is a directory `docs/<n>-<section>/` with its own `_sidebar.yml`:

```yaml
# Website sidebar group config for this directory. Nested groups use their own _sidebar.yml.
# @property {string} <icon> - Required. UnoCSS icon class, e.g. i-lucide:store.
#   - Lucide icon names: curl -fsSL https://cdn.jsdelivr.net/npm/lucide-static@latest/icon-nodes.json | jq -r 'keys[]'
# @property {Record<string, string>} <text> - Required. Localized group names (plain text).

<icon>: i-lucide:hard-drive-download
<text>:
  en: Write an image
  cn: 写镜像
  ja: イメージを書く
```

The article order comes from the numbered directories, not from the YAML.

## faq.yml

One per article. The questions the page raises, answered in all three
languages, rendered at the end of the page body.

```yaml
id: x-osiso-2-write-an-image-02-the-tools

data:
  - name:
      en: about this page
      cn: 关于本页
      ja: このページについて
    qa:
      - id: which-tool-should-i-use
        question:
          en: Which tool should I use?
          cn: 我该用哪个工具？
          ja: どのツールを使えばよいですか？
        answer:
          en: >
            Two to four sentences. Self-contained — the reader may arrive at the
            FAQ without reading the body.
          cn: >
            两到四句话。要能独立成立 —— 读者可能直接跳到 FAQ。
          ja: >
            2〜4文で。本文を読まず FAQ だけ見る人もいるので、独立して成立するように。
        confidence: 9
        reference:
          - docs/2-write-an-image/02-the-tools/en.md
          - docs/2-write-an-image/02-the-tools/cn.md
          - docs/2-write-an-image/02-the-tools/ja.md
```

## Before you open a pull request

```sh
npm install
npm run check      # languages, links, format, generated files
npm run build      # regenerate public/
```

Then commit `docs/` **and** the generated files under `public/` that are not
ignored (`nav.json`, `llms.txt`, `sitemap.xml` are ignored — CI builds them;
`catalog.json` is the fallback copy and is committed).

Wait — the generated article fragments and `public/docs/**` are gitignored.
CI runs `npm run build` before `wrangler deploy`. If you change the build
script, run it and commit anything that is not ignored.

## House style

Practical, specific, opinionated. Concrete commands, real device names, real
numbers. Short paragraphs, one idea each. No "in this article we will explore".
The three language versions must say the same thing with the same facts,
numbers, commands and links — only the language of the prose differs.
