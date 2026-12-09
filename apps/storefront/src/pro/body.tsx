/**
 * Wraps the page inside `<body>` (root layout): a place for site-wide providers and floating widgets (a cookie
 * banner, a chat button). Nothing extra in the plain store.
 */
export default async function ProBody({ children }: { children: React.ReactNode }): Promise<React.ReactNode> {
  return <>{children}</>
}
