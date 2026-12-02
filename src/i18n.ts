// 多语言：语言怎么定，界面文案怎么给。
//
// 语言的来源，按优先级：
//   1. 路径前缀  /osiso/cn/…  —— 显式，最优先
//   2. 主机名    cn.x-cmd.com —— 隐式
//   3. 默认      英文
//
// 英文是默认语言，URL 里不带前缀。

export const LANGS = ['en', 'cn', 'ja'] as const
export type Lang = (typeof LANGS)[number]

export const DEFAULT_LANG: Lang = 'en'

/** 语言的展示名（在自己的语言里写自己的名字） */
export const LANG_NAMES: Record<Lang, string> = {
  en: 'English',
  cn: '简体中文',
  ja: '日本語',
}

/** hreflang 属性值 */
export const LANG_HTML: Record<Lang, string> = {
  en: 'en',
  cn: 'zh-Hans',
  ja: 'ja',
}

const UI: Record<Lang, Record<string, string>> = {
  en: {
    tagline: 'How to write a system image, and how to install a system from it.',
    catalog: 'Image catalog',
    overview: 'Overview',
    onThisPage: 'On this page',
    languages: 'Languages',
    home: 'Home',
    allSections: 'All sections',
    readMore: 'Read',
    releases: 'releases',
    images: 'images',
    mirror: 'Mirror',
    official: 'Official',
    china: 'China',
    size: 'Size',
    sha256: 'SHA-256',
    download: 'Download',
    version: 'Version',
    architecture: 'Architecture',
    source: 'Source',
    notFound: 'Not found',
    notFoundBody: 'That page does not exist. Try the overview, or the image catalog.',
    backHome: 'Back to the overview',
    catalogIntro:
      'Every release below has a China-region mirror. Sizes and checksums come from the distribution’s own manifest.',
    catalogNote:
      'The catalog is the single source of truth, shared by the x osiso command line, this site and the desktop flasher.',
    inThisRelease: 'In this release',
    allReleases: 'All releases',
    footerNote: 'osiso — articles and image catalog.',
    sourceRepo: 'Catalog source',
  },
  cn: {
    tagline: '怎么把系统镜像写进 U 盘，又怎么从它把系统装上。',
    catalog: '镜像目录',
    overview: '总览',
    onThisPage: '本页内容',
    languages: '语言',
    home: '首页',
    allSections: '全部章节',
    readMore: '阅读',
    releases: '个版本',
    images: '个镜像',
    mirror: '镜像源',
    official: '官方',
    china: '中国区',
    size: '大小',
    sha256: 'SHA-256',
    download: '下载',
    version: '版本',
    architecture: '架构',
    source: '来源',
    notFound: '没有这一页',
    notFoundBody: '这一页不存在。可以从总览进，或者去看镜像目录。',
    backHome: '回到总览',
    catalogIntro: '下面每个版本都有中国区的下载源。大小与校验和取自各发行版自己的清单。',
    catalogNote: '这份目录是唯一事实源，x osiso 命令行、本站与图形化烧录器共用同一份。',
    inThisRelease: '这个版本里',
    allReleases: '全部版本',
    footerNote: 'osiso —— 文章与镜像目录。',
    sourceRepo: '目录源码',
  },
  ja: {
    tagline: 'システムイメージを USB に書き込む方法と、そこからシステムをインストールする方法。',
    catalog: 'イメージカタログ',
    overview: '概要',
    onThisPage: 'このページの内容',
    languages: '言語',
    home: 'ホーム',
    allSections: 'すべてのセクション',
    readMore: '読む',
    releases: 'リリース',
    images: 'イメージ',
    mirror: 'ミラー',
    official: '公式',
    china: '中国',
    size: 'サイズ',
    sha256: 'SHA-256',
    download: 'ダウンロード',
    version: 'バージョン',
    architecture: 'アーキテクチャ',
    source: 'ソース',
    notFound: 'ページがありません',
    notFoundBody: 'そのページは存在しません。概要かイメージカタログへどうぞ。',
    backHome: '概要へ戻る',
    catalogIntro: '以下の各リリースには中国地域のミラーがあります。サイズとチェックサムは各ディストリビューションの清单から取得しています。',
    catalogNote: 'このカタログは唯一の情報源で、x osiso コマンドライン、このサイト、デスクトップ書き込みツールが共有します。',
    inThisRelease: 'このリリースの内容',
    allReleases: 'すべてのリリース',
    footerNote: 'osiso —— 記事とイメージカタログ。',
    sourceRepo: 'カタログのソース',
  },
}

export function t(lang: Lang, key: string): string {
  return UI[lang]?.[key] ?? UI[DEFAULT_LANG][key] ?? key
}

/** 语言不明确时，替一段文案挑一个可用的语言 */
export function pick<T>(obj: Record<string, T> | undefined, lang: Lang): T | undefined {
  if (!obj) return undefined
  return (obj as any)[lang] ?? (obj as any)[DEFAULT_LANG] ?? (obj as any).cn ?? (obj as any).ja
}

/**
 * 从路径与主机名里解析语言。
 * 返回剥掉语言前缀之后的路径。
 */
export function resolveLang(pathname: string, hostname: string): { lang: Lang; rest: string } {
  const segs = pathname.split('/').filter(Boolean)

  // 1. 路径前缀
  const first = segs[0]
  if (first && (LANGS as readonly string[]).includes(first)) {
    const lang = first as Lang
    const rest = '/' + segs.slice(1).join('/')
    return { lang, rest: rest === '/' ? '/' : rest }
  }

  // 2. 主机名
  const host = hostname.toLowerCase()
  if (host.startsWith('cn.') || host.startsWith('hk.')) return { lang: 'cn', rest: pathname }
  if (host.startsWith('ja.')) return { lang: 'ja', rest: pathname }

  return { lang: DEFAULT_LANG, rest: pathname }
}

/** 给某种语言生成同一个页面的 URL */
export function langUrl(lang: Lang, path: string): string {
  const clean = path === '/' ? '' : path.replace(/\/+$/, '')
  if (lang === DEFAULT_LANG) return clean || '/'
  return `/${lang}${clean}`
}
