---
name: osiso-site
description: The osiso site — articles on writing a system image and installing a system, in English, Chinese and Japanese, plus the live image catalog. Use when writing or editing an article, changing the site chrome or routing, or when you need the osiso catalog of distribution images, checksums and mirrors.
---

# osiso 站点

站点在 <https://x-cmd.com/osiso/>。文章讲**怎么把系统镜像写进 U 盘**、
**怎么从它把系统装上**；镜像目录页实时读数据仓。

- 站：`osiso-dev/osiso` —— 文章 + Worker
- 数据：`x-cmd/osiso` —— 发行版镜像目录（唯一事实源）
- 应用：`osiso-dev/app` —— 图形化烧录器

## 1. 写文章

```sh
cd ~/.x-repo/github.com/osiso-dev/osiso
mkdir -p docs/2-write-an-image/04-something
# 写 en.md / cn.md / ja.md / faq.yml —— 三种语言一起
node scripts/check.mjs
node scripts/build.mjs
```

规矩(细节看 `CONTRIBUTING.md`):

- **一个 `#`,不用 `##`,不要 front matter。** 语言在文件名里。
- **三种语言一起写。** 少一种,那个语言下这一页就是 404。
- 交叉链接:`[→ 标题](../../<段>/<篇>/<语言>.md)`,语言后缀与文件一致。
- 代码块只用 ```sh 与 ```text;表格放文章后面;提示用 **加粗** 引导,不用引用块。

## 2. 改站点

```sh
npm run dev       # 本地
npm run deploy   # → x-cmd.com/osiso
```

- Worker 在 `src/`:`index.ts` 路由、`layout.ts` 页面外壳、`i18n.ts` 语言与文案、
  `catalog.ts` 镜像目录。
- **文章正文在构建期渲染**(边缘不带 markdown 解析器);
  **镜像目录在运行时取**(数据仓 → 边缘缓存 30 分钟 → 构建时的副本兜底)。
- 语言判定:路径前缀优先(`/osiso/cn/…`),其次主机名(`cn.x-cmd.com`),默认英文。

## 3. 查镜像

站点页面:<https://x-cmd.com/osiso/images/>

程序读数据仓的 `catalog.json`:

```sh
curl -s https://raw.githubusercontent.com/x-cmd/osiso/main/catalog.json \
  | jq -r '.releases[] | .id'
```

每个镜像文件有:

| 字段 | 是什么 |
| --- | --- |
| `urls.<源 id>` | 该源提供的 URL |
| `url` | 默认源(位置未知时) |
| `url-cn` | 中国区的 URL |
| `size` / `sha256` | 字节数与校验和 |

**中国区是必填项** —— 数据仓里每个发行版都必须有 `region: cn` 的源。

## 4. 什么时候找 owner

- 文章的事实、命令、数字 —— 自己核对,但**命令要真跑过**。
- 目录(镜像)的数据 —— 改数据仓 [`x-cmd/osiso`](https://github.com/x-cmd/osiso),
  不要改站点这边的副本。
- 路线与取舍 —— 总工部 [`osiso-dev/mneme`](https://github.com/osiso-dev/mneme)(私有)。
