/**
 * A tiny Server-Sent Events reader (pure, tested): feed it text chunks as they arrive, get the complete events back.
 * Used by callIntegration() for streaming API calls. Only `event:` and `data:` lines matter here.
 */
export type SseEvent = { event: string; data: string }

export function sseReader() {
  let buf = ""
  return {
    /** Add a chunk; returns the events completed by it (an event ends at a blank line). */
    push(chunk: string): SseEvent[] {
      buf += chunk.replace(/\r\n?/g, "\n")
      const out: SseEvent[] = []
      let i: number
      while ((i = buf.indexOf("\n\n")) !== -1) {
        const block = buf.slice(0, i)
        buf = buf.slice(i + 2)
        let event = "message"
        const data: string[] = []
        for (const line of block.split("\n")) {
          if (!line || line.startsWith(":")) continue
          const c = line.indexOf(":")
          const field = c === -1 ? line : line.slice(0, c)
          const value = c === -1 ? "" : line.slice(c + 1).replace(/^ /, "")
          if (field === "event") event = value
          else if (field === "data") data.push(value)
        }
        if (data.length) out.push({ event, data: data.join("\n") })
      }
      return out
    },
  }
}
