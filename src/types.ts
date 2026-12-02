export interface Env {
  ASSETS: Fetcher
}

export interface NavLang {
  title: string
  url: string
  path: string
}

export interface NavArticle {
  id: string
  langs: Record<string, NavLang>
}

export interface NavSection {
  id: string
  icon: string
  names: Record<string, string>
  articles: NavArticle[]
}

export interface Nav {
  sections: NavSection[]
}
