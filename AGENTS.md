# AGENTS.md — osiso site

The site at <https://x-cmd.com/osiso/>: articles on writing a system image and
installing a system, plus the image catalog.

This is a **standalone Cloudflare Worker** with its own `wrangler.jsonc`. It
owns the `x-cmd.com/osiso*` route. It is not rendered by the x-cmd.com
packaging platform — but its `docs/` tree follows the `x-cmd/dbnomics`
conventions, so it stays portable.

The cross-repo map lives in the private headquarters:
[osiso-dev/mneme](https://github.com/osiso-dev/mneme).

## The rules that matter

1. **Three languages or none.** An article exists as `en.md`, `cn.md` and
   `ja.md`. The language is the filename; nothing in the file marks it. A page
   that exists only in English is a 404 in the other two. `npm run check`
   enforces it.
2. **One `#` heading per file.** No `##`, no front matter. The build puts the
   title in the page chrome and strips it from the body.
3. **Cross-links carry the language**: `[→ Label](../../<section>/<article>/<lang>.md)`.
   The build rewrites `.md` to the clean URL. The `<lang>` suffix must match
   the file being written.
4. **The image catalog is not in this repo.** It is read at runtime from
   [`x-cmd/osiso`](https://github.com/x-cmd/osiso), the single source of truth.
   Do not copy the release list here.
5. **One route, one worker.** `x-cmd.com/osiso*` is bound by this repo only.
   Two workers on one route overwrote each other in the x-cmd.com incident of
   2026-11-01.

## Commands

```sh
npm install
npm run build      # docs/ → public/  (article bodies, nav.json, llms.txt, sitemap.xml)
npm run check      # languages, cross-links, format, generated files up to date
npm run dev        # build + wrangler dev
npm run deploy    # build + wrangler deploy
```

## Layout

```
docs/<n>-<section>/_sidebar.yml        group icon + localized group name
docs/<n>-<section>/<NN>-<article>/     en.md, cn.md, ja.md, faq.yml
scripts/build.mjs                      render the articles, generate nav.json
scripts/check.mjs                      validate
src/index.ts                           routing
src/layout.ts                          the page chrome
src/i18n.ts                            language resolution and UI strings
src/catalog.ts                         the image catalog, fetched at runtime
public/                                static assets and build output
```

## How a page is assembled

1. The build renders each `<lang>.md` to HTML (with the FAQ appended) and
   writes `public/a/<section>/<article>/<lang>.html`.
2. The build writes `public/nav.json` — the tree the sidebar is drawn from.
3. The Worker matches the path against `nav.json`, fetches the fragment from
   the assets binding, and wraps it in the page chrome.
4. `/images/` is different: the Worker fetches `catalog.json` from the data
   repo at runtime (edge-cached, 30 minutes) and renders the page from it,
   falling back to the copy the build captured.

## Writing

See [CONTRIBUTING.md](CONTRIBUTING.md) for the full format spec and the
allowed link targets. The short version: one `#`, no front matter, code
fences only `sh` and `text`, tables near the end, bold lead-ins instead of
callout syntax, and the three languages in one commit.

## Conventions

- `README.md` (English) + `README.cn.md` (Chinese).
- `AGENTS.md` and `CONTRIBUTING.md` are single-file, English.
- Commit messages in English, describing **what changed**.
- One logical change per commit — one article (in all three languages), or one
  renderer change.

## Do not

- Do not edit `public/a/**` or `public/docs/**` — they are build output.
- Do not hand-write the image catalog here.
- Do not add a second worker on the `x-cmd.com/osiso*` route.
- Do not add a page in one language only.

## See also

- [CONTRIBUTING.md](CONTRIBUTING.md) — the format spec.
- [SKILL.md](SKILL.md) — the agent recipe.
- [x-cmd/osiso](https://github.com/x-cmd/osiso) — the catalog.
- [osiso-dev/mneme](https://github.com/osiso-dev/mneme) — the ecosystem map.
