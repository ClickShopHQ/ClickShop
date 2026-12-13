import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getArticle, getBlog, htmlToText } from "@lib/content"
import { storeName } from "@lib/runtime-env"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ContentHtml from "@modules/content/components/content-html"
import { formatContentDate } from "@modules/content/components/date"

// A blog post from src/content/blog/<blog>/<article>.json.
export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

type Props = { params: Promise<{ countryCode: string; blog: string; article: string }> }

const load = async (props: Props) => {
  const params = await props.params
  const blog = getBlog(params.blog)
  const article = blog ? getArticle(blog.handle, params.article) : null
  if (!blog || !article) {
    notFound()
  }
  return { blog, article }
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { article } = await load(props)
  const description =
    article.seo?.description || htmlToText(article.excerpt_html || article.body_html) || undefined
  return {
    title: article.seo?.title || `${article.title} | ${storeName()}`,
    description,
    openGraph: {
      type: "article",
      title: article.seo?.title || article.title,
      description,
      ...(article.published_at ? { publishedTime: article.published_at } : {}),
      ...(article.author ? { authors: [article.author] } : {}),
      ...(article.image?.url ? { images: [{ url: article.image.url, alt: article.image.alt }] } : {}),
    },
  }
}

export default async function ArticlePage(props: Props) {
  const { blog, article } = await load(props)
  const date = formatContentDate(article.published_at)

  return (
    <article className="content-container py-12 max-w-3xl" data-testid="article-page" dir="auto">
      <LocalizedClientLink
        href={`/blogs/${blog.handle}`}
        className="text-small-regular text-ui-fg-subtle hover:text-ui-fg-base"
      >
        {blog.title}
      </LocalizedClientLink>
      <h1 className="text-2xl-semi mt-2 mb-2">{article.title}</h1>
      {(date || article.author) && (
        <p className="text-small-regular text-ui-fg-subtle mb-8">
          {[date, article.author].filter(Boolean).join(" · ")}
        </p>
      )}
      {article.image?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={article.image.url}
          alt={article.image.alt || article.title}
          className="w-full rounded-rounded mb-8"
        />
      )}
      <ContentHtml html={article.body_html} data-testid="article-body" />
      {!!article.tags?.length && (
        <ul className="flex flex-wrap gap-2 mt-8">
          {article.tags.map((t) => (
            <li
              key={t}
              className="text-small-regular text-ui-fg-subtle border border-ui-border-base rounded-rounded px-2 py-0.5"
            >
              {t}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
