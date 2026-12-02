// 镜像目录：实时从数据仓取，取不到就用构建时抓的兜底副本。
//
// 为什么要实时取：数据仓是唯一事实源，而且外部用户可以直接往那里提 PR
// 加发行版、加镜像源 —— 那些改动应该直接出现在站点上，不必等站点重新部署。
//
// 为什么还要兜底：GitHub raw 偶尔抽风，站点不能跟着挂。

export interface CatalogFile {
  id: string
  name: Record<string, string>
  version?: string
  arch?: string[]
  path: string
  size?: number
  sha256?: string
  'carried-by'?: string[]
  urls: Record<string, string>
  url?: string
  'url-cn'?: string
}

export interface CatalogSource {
  id: string
  region: 'global' | 'cn'
  name: Record<string, string>
  base: string
  note?: string
}

export interface CatalogRelease {
  id: string
  distro: string
  release: string
  name: Record<string, string>
  codename?: string
  released?: string
  eol?: string
  homepage?: string
  arch?: string[]
  default: string
  'cn-default': string
  note?: string
  sources: CatalogSource[]
  files: CatalogFile[]
}

export interface Catalog {
  releases: CatalogRelease[]
}

const CATALOG_URL = 'https://raw.githubusercontent.com/x-cmd/osiso/main/catalog.json'
const TTL_SECONDS = 1800

/**
 * 取目录。优先实时（带边缘缓存），失败时回落到构建时抓的副本。
 */
export async function getCatalog(ctx: ExecutionContext, env: Env): Promise<Catalog | null> {
  // 1. 实时取，走 Cloudflare 的边缘缓存
  try {
    const res = await fetch(CATALOG_URL, {
      headers: { 'user-agent': 'osiso-site (+https://x-cmd.com/osiso)' },
      cf: { cacheTtl: TTL_SECONDS, cacheEverything: true },
    })
    if (res.ok) {
      const cat = (await res.json()) as Catalog
      if (cat?.releases?.length) return cat
    }
  } catch {
    // 网络挂了，往下走兜底
  }

  // 2. 兜底：构建时抓的那份（静态资源）
  try {
    const res = await env.ASSETS.fetch(new Request('https://x-cmd.com/catalog.json'))
    if (res.ok) {
      const cat = (await res.json()) as Catalog
      if (cat?.releases?.length) return cat
    }
  } catch {
    // 兜底也没有
  }

  return null
}

/** 按发行版分组 */
export function groupByDistro(catalog: Catalog): Map<string, CatalogRelease[]> {
  const map = new Map<string, CatalogRelease[]>()
  for (const r of catalog.releases) {
    if (!map.has(r.distro)) map.set(r.distro, [])
    map.get(r.distro)!.push(r)
  }
  return map
}

export function formatSize(bytes?: number): string {
  if (!bytes) return '—'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let v = bytes
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(v >= 100 || i === 0 ? 0 : 1)} ${units[i]}`
}
