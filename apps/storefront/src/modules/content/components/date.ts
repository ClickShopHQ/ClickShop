/** "12 March 2025" style date for content, or null when missing/invalid. */
export const formatContentDate = (value: string | undefined | null): string | null => {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
}
