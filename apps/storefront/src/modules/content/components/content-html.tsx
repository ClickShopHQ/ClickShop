import { sanitizeContentHtml } from "@lib/content"

/** Store content HTML (src/content/), sanitized. `dir="auto"` keeps Hebrew text right-to-left. */
const ContentHtml = ({
  html,
  className,
  "data-testid": testId,
}: {
  html: string | undefined | null
  className?: string
  "data-testid"?: string
}) => (
  <div
    dir="auto"
    className={["content-html", className].filter(Boolean).join(" ")}
    data-testid={testId}
    dangerouslySetInnerHTML={{ __html: sanitizeContentHtml(html) }}
  />
)

export default ContentHtml
