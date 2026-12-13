import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getBlog, htmlToText, listArticles } from "@lib/content"
import { storeName } from "@lib/runtime-env"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { formatContentDate } from "@modules/content/components/date"

// A blog from src/content/blog/<blog>/ — its posts, newest first.
export const dynamic = "force-static"
// The store's cache time comes from its catalogue fetches (lib/data/cookies.ts getCacheOptions, set in the hosting
// panel); this is only the ceiling, one week = MAX_TTL_SECONDS in lib/cache-settings.ts. Next needs a literal here.
export const revalidate = 604800

type Props = { params: Promise<{ countryCode: string; blog: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const params = await props.params
  const blog = getBlog(params.blog)
  if (!blog) {
    notFound()
  }
  return {
    title: `${blog.title} | ${storeName()}`,
    description: `${blog.title} — posts from ${storeName()}.`,
  }
}

export default async function BlogPage(props: Props) {
  const params = await props.params
  const blog = getBlog(params.blog)
  if (!blog) {
    notFound()
  }
  const articles = listArticles(blog.handle)

  return (
    <div className="content-container py-12 max-w-3xl" data-testid="blog-page">
      <h1 className="text-2xl-semi mb-8" dir="auto">
        {blog.title}
      </h1>
      {articles.length ? (
        <ul className="flex flex-col gap-y-8">
          {articles.map((a) => {
            const date = formatContentDate(a.published_at)
            const excerpt = htmlToText(a.excerpt_html || a.body_html, 240)
            return (
              <li
                key={a.handle}
                className="border-b border-ui-border-base pb-8 last:border-none"
                data-testid="blog-article"
                dir="auto"
              >
                <LocalizedClientLink
                  href={`/blogs/${blog.handle}/${a.handle}`}
                  className="flex flex-col gap-y-2 group"
                >
                  {a.image?.url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={a.image.url}
                      alt={a.image.alt || a.title}
                      loading="lazy"
                      className="w-full max-h-80 object-cover rounded-rounded mb-2"
                    />
                  )}
                  <h2 className="text-xl-semi group-hover:text-ui-fg-subtle">{a.title}</h2>
                  {(date || a.author) && (
                    <p className="text-small-regular text-ui-fg-subtle">
                      {[date, a.author].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  {excerpt && <p className="text-base-regular text-ui-fg-base">{excerpt}</p>}
                </LocalizedClientLink>
              </li>
            )
          })}
        </ul>
      ) : (
        <p className="text-ui-fg-subtle">There are no posts yet.</p>
      )}
    </div>
  )
}
