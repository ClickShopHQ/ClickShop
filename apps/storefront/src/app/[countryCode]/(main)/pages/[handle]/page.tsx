import { Metadata } from "next"
import { notFound } from "next/navigation"

import { getPage, htmlToText } from "@lib/content"
import { storeName } from "@lib/runtime-env"
import ContentHtml from "@modules/content/components/content-html"
import { PolicyPage } from "@modules/policies/templates"

// A page from src/content/pages/<handle>.json (e.g. imported from Shopify).
export const dynamic = "force-static"
export const revalidate = 60

type Props = { params: Promise<{ countryCode: string; handle: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { handle } = await props.params
  const page = getPage(handle)
  if (!page) {
    notFound()
  }
  return {
    title: page.seo?.title || `${page.title} | ${storeName()}`,
    description: page.seo?.description || htmlToText(page.body_html) || undefined,
  }
}

export default async function ContentPageRoute(props: Props) {
  const { handle } = await props.params
  const page = getPage(handle)
  if (!page) {
    notFound()
  }
  return (
    <PolicyPage title={page.title}>
      <ContentHtml html={page.body_html} data-testid="content-page-body" />
    </PolicyPage>
  )
}
