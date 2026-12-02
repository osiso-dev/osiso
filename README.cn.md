# osiso —— 站点

**怎么把系统镜像写进 U 盘，又怎么从它把系统装上。**

发布在 <https://x-cmd.com/osiso/>。每一页都有英文、简体中文与日文三个版本。

这是一个**独立的 Cloudflare Worker** —— 自带 `wrangler.jsonc`，独占
`x-cmd.com/osiso*` 路由，不走 x-cmd.com 的打包平台。

## 站上有什么

| | |
| --- | --- |
| **文章** | `docs/<n>-<段>/<NN>-<篇>/{en,cn,ja}.md` —— 镜像是什么、工具怎么选、怎么引导、怎么分区安装 |
| **镜像目录** | `/osiso/images/` —— 实时读自数据仓：每个版本、架构、文件、大小、校验和与下载源 |
| **原始 markdown** | `/osiso/docs/**` —— 每页的源文件，可直接下载，给 agent 用 |
| **llms.txt** | `/osiso/llms.txt` —— 给模型看的站点说明 |

## 三块拼起来

```
docs/              文章 markdown（人改的是这里）
scripts/build.mjs  构建：渲染正文、生成 nav.json、复制原始 markdown
src/               Worker：路由、页面外壳、多语言、镜像目录
public/            静态资源与构建产物
```

- **正文在构建期渲染。** 边缘上不装 markdown 解析器，Worker 只做路由、页面
  外壳与语言切换。
- **镜像目录在运行时取。** 数据来自
  [`x-cmd/osiso`](https://github.com/x-cmd/osiso)（唯一事实源），
  构建时的那份只是兜底。别人往数据仓提 PR 加一个发行版，站点不用重新部署
  就多一条。

## 命令

```sh
npm install
npm run build      # docs/ → public/
npm run check      # 语言、交叉链接、格式、生成物是否最新
npm run dev        # 构建 + wrangler dev
npm run deploy    # 构建 + wrangler deploy → x-cmd.com/osiso
```

## URL

| 路径 | 是什么 |
| --- | --- |
| `/osiso/` | 英文首页 |
| `/osiso/cn/…`、`/osiso/ja/…` | 同一批页面的中文与日文版 |
| `/osiso/<段>/<篇>/` | 一篇文章 |
| `/osiso/images/` | 镜像目录 |
| `/osiso/images/<发行版>/` | 单个发行版 |
| `/osiso/docs/**` | 原始 markdown |
| `/osiso/llms.txt`、`/osiso/sitemap.xml` | 给机器读的 |

英文是默认语言，URL 里不带前缀。文章里的链接写成文件系统的样子
`../../<段>/<篇>/<语言>.md`，构建时改写成上面这些干净 URL。

## 写一篇文章

1. 建目录 `docs/<n>-<段>/<NN>-<篇>/`，写 `{en,cn,ja}.md` 与 `faq.yml`。
   **三种语言一起写** —— 少一种，那个语言下这一页就是 404。
2. 一个 `#` 标题，不用 `##`，不要 front matter。语言在文件名里。
3. 交叉链接：`[→ 标题](../../<段>/<篇>/<语言>.md)` —— 语言后缀跟你写的文件一致。
4. `faq.yml` 放这一页引出的问题，三种语言都答，渲染在正文末尾。
5. `npm run check` 要过。

细节见 [CONTRIBUTING.md](CONTRIBUTING.md)。

## 相关

- 数据：<https://github.com/x-cmd/osiso>
- 应用：<https://github.com/osiso-dev/app>
- 总工部（私有）：<https://github.com/osiso-dev/mneme>

## 许可

MIT，见 [LICENSE](LICENSE)。**本仓不含镜像文件本身**；各发行版与商标归各自权利人。
