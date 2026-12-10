"use client"

import { usePathname, useSearchParams } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"

/**
 * A thin bar at the top of the window from the moment a link is clicked until the new page is on screen.
 *
 * A page that is rendered per request (a category, the catalogue, search, cart, account) needs one round trip to the
 * server before anything changes; without this the click looks ignored for that time. Mounted once in the root
 * layout. The old page stays until the new one is ready (no skeleton — see the note in `cart/` about loading.tsx).
 *
 * - Starts on a plain left click on a same-origin link to another page or query (not a new tab, not a download,
 *   not a `#` jump on the same page), and on a same-origin GET form submit.
 * - Stops when the address (path or query) changes, or after 15 s.
 * - A part of the page with its own indicator opts out with `data-nav-progress="off"` on any ancestor.
 * - Colour: the CSS variable `--nav-progress-color` as seen by the clicked link (so a design can set it on its own
 *   root), else `currentColor` of `<body>`.
 */
export default function NavigationProgress() {
  const [on, setOn] = useState(false)
  const [color, setColor] = useState<string | undefined>()
  const safety = useRef<number | undefined>(undefined)

  useEffect(() => {
    const start = (from: Element) => {
      const c = getComputedStyle(from).getPropertyValue("--nav-progress-color").trim()
      setColor(c || undefined)
      setOn(true)
      window.clearTimeout(safety.current)
      safety.current = window.setTimeout(() => setOn(false), 15000)
    }

    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null
      if (!a || a.closest('[data-nav-progress="off"]')) return
      if (a.hasAttribute("download")) return
      const target = a.getAttribute("target")
      if (target && target !== "_self") return
      if (!isOtherPage(a.href)) return
      start(a)
    }

    const onSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null
      if (!form || form.closest('[data-nav-progress="off"]')) return
      // a GET form navigates; a POST form (server action, sign-in, add to cart) has its own pending state
      const method = (e.submitter?.getAttribute("formmethod") || form.getAttribute("method") || "get").toLowerCase()
      if (method !== "get" || typeof form.action !== "string") return
      if (new URL(form.action, location.href).origin !== location.origin) return
      start(form)
    }

    document.addEventListener("click", onClick, true)
    document.addEventListener("submit", onSubmit, true)
    return () => {
      document.removeEventListener("click", onClick, true)
      document.removeEventListener("submit", onSubmit, true)
      window.clearTimeout(safety.current)
    }
  }, [])

  return (
    <>
      <Suspense fallback={null}>
        <Arrived onArrive={() => setOn(false)} />
      </Suspense>
      <Bar on={on} color={color} />
    </>
  )
}

/** Same origin, and a different path or query than the current page (a hash-only change is a jump, not a load). */
function isOtherPage(href: string) {
  let u: URL
  try {
    u = new URL(href, location.href)
  } catch {
    return false
  }
  if (u.origin !== location.origin) return false
  return u.pathname !== location.pathname || u.search !== location.search
}

/** Calls `onArrive` whenever the address (path or query) changes. */
function Arrived({ onArrive }: { onArrive: () => void }) {
  const pathname = usePathname()
  const search = useSearchParams()?.toString()
  useEffect(() => onArrive(), [pathname, search]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

/** Grows towards 90% while `on`, then fills and fades out. */
function Bar({ on, color }: { on: boolean; color?: string }) {
  const [shown, setShown] = useState(false)
  useEffect(() => {
    if (on) return setShown(true)
    const t = setTimeout(() => setShown(false), 250)
    return () => clearTimeout(t)
  }, [on])
  if (!shown && !on) return null
  return (
    <div
      aria-hidden="true"
      data-testid="nav-progress"
      style={{ position: "fixed", insetInline: 0, top: 0, height: 3, zIndex: 2147483000, pointerEvents: "none" }}
    >
      <style>
        {"@keyframes nav-progress-grow{from{transform:scaleX(0)}to{transform:scaleX(.9)}}" +
          ".nav-progress-fill{transform-origin:left}[dir=rtl] .nav-progress-fill{transform-origin:right}"}
      </style>
      <div
        className="nav-progress-fill"
        style={{
          height: "100%",
          background: color || "currentColor",
          ...(on
            ? { animation: "nav-progress-grow 8s cubic-bezier(.08,.8,.2,1) forwards" }
            : { transform: "scaleX(1)", opacity: 0, transition: "opacity 200ms ease 50ms" }),
        }}
      />
    </div>
  )
}
