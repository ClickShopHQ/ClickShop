import "server-only"

import fs from "fs"
import path from "path"
import sanitizeHtml from "sanitize-html"

// Fixed-name files are imported statically, so they are bundled (and work in the edge middleware too).
// The template ships them as `[]` / `{}`; the Shopify importer or the store's AI agent overwrites them.
import menusJson from "../content/menus.json"
import { getRedirects, type Redirect } from "./content-redirects"

export { getRedirects }
export type { Redirect }

/**
 * Store content kept as JSON files under `src/content/` (see AGENTS.md → "Store content"):
 *
 *   pages/<handle>.json                       ContentPage
 *   blog/<blog>/_blog.json                    { handle, title }
 *   blog/<blog>/<article>.json                Article
 *   menus.json                                Menus
 *   redirects.json                            Redirect[]
 *   policies/<privacy|terms|shipping|returns>.json   Policy
 *
 * Every reader returns empty/null when a file or folder is missing — a store without content looks exactly like
 * the plain template. The folder is read from disk at render time; next.config.js `outputFileTracingIncludes`
 * copies it into the standalone build (it is fixed at build time, like the rest of the source).
 */

export type Seo = { title?: string; description?: string }

export type ContentPage = {
  handle: string
  title: string
  body_html: string
  seo?: Seo
  updated_at?: string
}

export type Blog = { handle: string; title: string }

export type Article = {
  handle: string
  title: string
  body_html: string
  excerpt_html?: string
  author?: string
  published_at?: string
  image?: { url: string; alt?: string }
  tags?: string[]
  seo?: Seo
}

export type MenuItem = { title: string; url: string; items?: MenuItem[] }

export type Menus = { main?: MenuItem[]; footer?: MenuItem[] }

export type PolicyKind = "privacy" | "terms" | "shipping" | "returns"

export type Policy = { title: string; body_html: string }

const CONTENT_DIR = path.join(process.cwd(), "src", "content")

// A handle becomes a file name: never let it climb out of the content folder.
const safe = (handle: string) => {
  let h = handle
  try {
    h = decodeURIComponent(handle)
  } catch {
    // already decoded (a literal "%")
  }
  return h && h.length <= 255 && !/[\/\\\0]/.test(h) && !h.startsWith(".") && !h.startsWith("_")
    ? h
    : null
}

function readJson<T>(...parts: string[]): T | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, ...parts), "utf8")) as T
  } catch {
    return null
  }
}

function listJsonFiles(...parts: string[]): string[] {
  try {
    return fs
      .readdirSync(path.join(CONTENT_DIR, ...parts))
      .filter((f) => f.endsWith(".json") && !f.startsWith("_"))
      .map((f) => f.slice(0, -".json".length))
  } catch {
    return []
  }
}

function listDirs(...parts: string[]): string[] {
  try {
    return fs
      .readdirSync(path.join(CONTENT_DIR, ...parts), { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => d.name)
  } catch {
    return []
  }
}

const isPage = (p: ContentPage | null): p is ContentPage =>
  !!p && typeof p.title === "string" && typeof p.body_html === "string"

export function getPage(handle: string): ContentPage | null {
  const h = safe(handle)
  if (!h) return null
  const page = readJson<ContentPage>("pages", `${h}.json`)
  return isPage(page) ? { ...page, handle: h } : null
}

export function listPages(): ContentPage[] {
  return listJsonFiles("pages")
    .map(getPage)
    .filter((p): p is ContentPage => !!p)
}

export function getBlog(handle: string): Blog | null {
  const h = safe(handle)
  if (!h || !listDirs("blog").includes(h)) return null
  const blog = readJson<Blog>("blog", h, "_blog.json")
  return { handle: h, title: typeof blog?.title === "string" && blog.title ? blog.title : h }
}

export function listBlogs(): Blog[] {
  return listDirs("blog")
    .map(getBlog)
    .filter((b): b is Blog => !!b)
}

const publishedTime = (a: Article) => {
  const t = a.published_at ? Date.parse(a.published_at) : NaN
  return Number.isNaN(t) ? 0 : t
}

export function getArticle(blog: string, handle: string): Article | null {
  const b = safe(blog)
  const h = safe(handle)
  if (!b || !h) return null
  const article = readJson<Article>("blog", b, `${h}.json`)
  return article && typeof article.title === "string" && typeof article.body_html === "string"
    ? { ...article, handle: h }
    : null
}

/** Newest first. */
export function listArticles(blog: string): Article[] {
  const b = safe(blog)
  if (!b) return []
  return listJsonFiles("blog", b)
    .map((h) => getArticle(b, h))
    .filter((a): a is Article => !!a)
    .sort((x, y) => publishedTime(y) - publishedTime(x))
}

const isMenuItems = (v: unknown): v is MenuItem[] => Array.isArray(v) && v.length > 0

export function getMenus(): Menus {
  const m = (menusJson ?? {}) as Menus
  return {
    main: isMenuItems(m.main) ? m.main : undefined,
    footer: isMenuItems(m.footer) ? m.footer : undefined,
  }
}

export function getPolicy(kind: PolicyKind): Policy | null {
  const p = readJson<Policy>("policies", `${kind}.json`)
  return p && typeof p.body_html === "string" ? p : null
}

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: [
    ...sanitizeHtml.defaults.allowedTags,
    "img",
    "figure",
    "figcaption",
    "picture",
    "source",
    "video",
    "iframe",
    "del",
    "ins",
    "s",
    "u",
    "sub",
    "sup",
  ],
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    "*": ["dir", "lang", "title", "style", "class"],
    a: ["href", "name", "target", "rel"],
    img: ["src", "srcset", "sizes", "alt", "width", "height", "loading"],
    source: ["src", "srcset", "type", "media", "sizes"],
    video: ["src", "poster", "controls", "width", "height", "muted", "loop", "playsinline"],
    iframe: ["src", "width", "height", "allow", "allowfullscreen", "frameborder", "title"],
    td: ["colspan", "rowspan"],
    th: ["colspan", "rowspan", "scope"],
  },
  allowedStyles: {
    "*": {
      "text-align": [/^(left|right|center|justify|start|end)$/],
      color: [/^[#a-z0-9(),.\s%]+$/i],
      "font-weight": [/^\w+$/],
      "font-style": [/^\w+$/],
      "text-decoration": [/^[\w\s-]+$/],
    },
  },
  allowedSchemes: ["http", "https", "mailto", "tel"],
  allowedSchemesByTag: { img: ["http", "https", "data"] },
  // Embedded video only from the usual players.
  allowedIframeHostnames: ["www.youtube.com", "www.youtube-nocookie.com", "player.vimeo.com"],
  transformTags: {
    a: (tagName, attribs) =>
      attribs.target === "_blank"
        ? { tagName, attribs: { ...attribs, rel: "noopener noreferrer" } }
        : { tagName, attribs },
  },
}

export const sanitizeContentHtml = (html: string | undefined | null): string =>
  html ? sanitizeHtml(html, SANITIZE) : ""

/** Plain text for meta descriptions. */
export const htmlToText = (html: string | undefined | null, max = 160): string => {
  const text = sanitizeHtml(html ?? "", { allowedTags: [], allowedAttributes: {} })
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
  return text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text
}
