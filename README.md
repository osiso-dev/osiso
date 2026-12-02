# osiso — the site

**How to write a system image, and how to install a system from one.**

Published at <https://x-cmd.com/osiso/>. Every page exists in English,
Simplified Chinese and Japanese.

This is a **standalone Cloudflare Worker** — it has its own `wrangler.jsonc` and
owns the `x-cmd.com/osiso*` route. It is not rendered by the x-cmd.com
packaging platform.

## What is here

| | |
| --- | --- |
| **Articles** | `docs/<n>-<section>/<NN>-<article>/{en,cn,ja}.md` — how images work, the tools, how to boot, how to partition and install. |
| **Image catalog** | `/osiso/images/` — every release, architecture, file, size, checksum and mirror, read live from the catalog repo. |
| **Raw markdown** | `/osiso/docs/**` — the source of every page, downloadable. Useful for agents. |
| **llms.txt** | `/osiso/llms.txt` — the site described for a model. |

## The three pieces

```
docs/            文章 markdown（人改的是这里）
scripts/build.mjs  构建：渲染正文、生成 nav.json、复制原始 markdown
src/             Worker：路由、页面外壳、多语言、镜像目录
public/          静态资源（style.css、favicon）与构建产物
```

- **The article body is rendered at build time.** The edge does not carry a
  markdown parser — the Worker only does routing, the page chrome and the
  language switcher.
- **The image catalog is fetched at runtime** from
  [`x-cmd/osiso`](https://github.com/x-cmd/osiso), the single source of truth,
  with the build-time copy as a fallback. A pull request that adds a release
  shows up here without redeploying the site.

## Commands

```sh
npm install
npm run build      # docs/ → public/
npm run check      # languages, cross-links, format, generated files
npm run dev        # build + wrangler dev
npm run deploy    # build + wrangler deploy → x-cmd.com/osiso
```

## URLs

| Path | What |
| --- | --- |
| `/osiso/` | English home |
| `/osiso/cn/…`, `/osiso/ja/…` | The same pages in Chinese and Japanese |
| `/osiso/<section>/<article>/` | An article |
| `/osiso/images/` | The image catalog |
| `/osiso/images/<distro>/` | One distribution |
| `/osiso/docs/**` | The raw markdown |
| `/osiso/llms.txt`, `/osiso/sitemap.xml` | Machine-readable |

English is the default language and carries no prefix. The article markdown
links use the filesystem shape `../../<section>/<article>/<lang>.md`; the build
rewrites them to the clean URLs above.

## Writing an article

1. `mkdir -p docs/<n>-<section>/<NN>-<article>/` and add `{en,cn,ja}.md` plus
   `faq.yml`. **All three languages, or the page is a 404 in the others.**
2. One `#` heading, no `##`, no front matter. The language is the filename.
3. Cross-links: `[→ Label](../../<section>/<article>/<lang>.md)` — the language
   suffix matches the file you are writing.
4. `faq.yml` holds the questions the page raises, answered in all three
   languages; it is rendered at the end of the page body.
5. `npm run check` must pass.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the details.

## Related

- the catalog: <https://github.com/x-cmd/osiso>
- the app: <https://github.com/osiso-dev/app>
- the design headquarters (private): <https://github.com/osiso-dev/mneme>

## License

MIT — see [LICENSE](LICENSE). The distribution images themselves are not
included; each distribution keeps its own license and trademark.
