import "@/styles/application.css"

import * as Comlink from "comlink"
import { webViewRpcEndpoint } from "@react-native-webview-rpc/web"
import { createInertiaApp, router } from "@inertiajs/react"
import { createRoot } from "react-dom/client"
import { toast } from "sonner"
import { pageKey, pages } from "@/lib/pages"

import { ThemeProvider } from "@/components/theme-provider"

const shell = document.getElementById("app")

// /_apps/<id>/... -- the shell is served per app group.
const appId = window.location.pathname.split("/")[2] ?? ""
const BASE = `/_apps/${appId}`

// ---------------------------------------------------------------- the token --

// The token the shell was opened with. A document request carries no header, so
// the url seeds it once and every visit after that sends it from here.
let appToken = shell?.dataset.accessToken ?? ""
let appTokenExpiresAt = Number(shell?.dataset.accessTokenTtl ?? 0)

router.on("before", (event) => {
  if (!appToken) return

  if (appTokenExpiresAt > 0 && Date.now() / 1000 >= appTokenExpiresAt) {
    console.warn("inertia: app token expired, waiting on a reopen")
  }

  event.detail.visit.headers["X-Opencloud-App-Token"] = appToken
})

// Reopening hands down a fresh token rather than reloading the frame, so
// swapping it here is all the next visit needs. The token is signed and
// verified upstream, so the source check is only to keep strangers from
// pushing a dud and stalling the frame.
window.addEventListener("message", (event) => {
  if (event.source !== window.parent) return

  const message = event.data
  if (message?.type !== "opencloud:app-token") return

  appToken = String(message.accessToken ?? "")
  appTokenExpiresAt = Number(message.accessTokenTtl ?? 0)
  console.debug("[plaat app] token: received from host", {
    present: !!appToken,
    expiresAt: appTokenExpiresAt,
  })
})

// --------------------------------------------------------- the host channel --

/** An extension as it crosses the channel: no functions, because they cannot. */
export type Wire = {
  /** The host replaces by id, so sending again updates rather than doubles. */
  id: string
  type: string
  /** The host's published point ids; the app names the ones it wants. */
  extensionPointIds: string[]
  label?: string
  /** A host icon name. One it does not know renders blank. */
  icon?: string
  href?: string
  priority?: number
  activeFor?: string[]
  /**
   * What to render, for a slot that takes a component. A component cannot be
   * JSON, so this names one the host owns and gives its props -- Inertia's page
   * object. A prop named `on*` is an action name, not a function: the host
   * supplies the closure and fires the action back at us.
   */
  node?: {
    component: string
    props?: Record<string, unknown>
    children?: Record<string, unknown[]>
  }
  extra?: Record<string, unknown>
}

/** A message: an event name and whatever JSON the two ends agree on. */
type Message = { event: string; data?: unknown }

/** Each side exposes this and wraps the other's. Symmetric, so nothing is proxied. */
type Door = { emit: (message: Message) => void | Promise<void> }

const DEFINE_THEME = "DEFINE_THEME"
const SET_VIEW = "SET_VIEW"
const ACTIVATE = "ACTIVATE"
const CONTRIBUTE = "CONTRIBUTE"

const PAIR_READY = "plaat.pair/ready"
const PAIR_ACCEPT = "plaat.pair/accept"

/**
 * One prefix for the whole protocol, so a devtools filter of "plaat" shows
 * both halves of it and nothing else. Never the token itself -- only whether
 * one arrived and when it expires.
 */
const log = (...args: unknown[]) => console.debug("[plaat app]", ...args)

const native = () => typeof window.ReactNativeWebView !== "undefined"

/** Who the server says may embed us; the frame cannot know this on its own. */
const ancestors = () =>
  (shell?.dataset.frameAncestors ?? "").split(" ").filter(Boolean)

/**
 * An opaque origin ("null") is a sandboxed frame and never the host. Past that
 * the server's list decides, with window.parent as a fallback for the ordinary
 * same-origin case where reading it is permitted.
 */
function addressable(origin: string) {
  if (origin === "null") return false
  if (ancestors().includes(origin)) return true
  try {
    return origin === window.parent.origin
  } catch {
    return false
  }
}

/**
 * Pairing. Web and native differ because the channels differ: a window's
 * message bus is shared with every other listener on the page, so the host
 * hands us a private MessagePort and the handshake exists to receive it. The
 * native bridge is already point-to-point and the host can see which document
 * sent each message, so there is nothing to hand over.
 *
 * The app announces first -- the host cannot post into a frame whose listener
 * has not run yet, and announcing removes the race rather than retrying it.
 */
function pair(): Promise<Comlink.Endpoint> {
  if (native()) return Promise.resolve(webViewRpcEndpoint)

  return new Promise((resolve) => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window.parent) return
      if (event.data?.kind !== PAIR_ACCEPT) return
      if (!addressable(event.origin)) {
        console.warn("[plaat app] pair: refused accept from", event.origin, "known:", ancestors())
        return
      }

      const port = event.ports[0]
      if (!port) {
        console.warn("[plaat app] pair: accept carried no port")
        return
      }

      // One channel per shell: a second accept is a stale frame or someone
      // else trying, and either way ours is already in hand.
      window.removeEventListener("message", onMessage)
      port.start()
      log("pair: accepted by", event.origin)
      resolve(port)
    }

    window.addEventListener("message", onMessage)

    const known = ancestors()
    log("pair: announcing", { appId, framed: window.parent !== window, ancestors: known })
    if (!known.length) {
      console.warn(
        "[plaat app] pair: no frame-ancestors on the shell, so there is nobody to announce to",
      )
    }

    for (const origin of known) {
      // A wrong origin throws rather than returning: the referer the server
      // derived it from can belong to a navigation of our own.
      try {
        window.parent.postMessage({ kind: PAIR_READY, appId }, origin)
      } catch (error) {
        console.warn("[plaat app] pair: could not announce to", origin, error)
      }
    }
  })
}

/** Applies host tokens to this document, so the app is themed by its host. */
/**
 * The host's own compiled stylesheet, so this app's widgets are drawn with the
 * host's tokens and utilities rather than a copy of them that drifts. It
 * carries the light and dark rules too, so the app follows the host's theme.
 *
 * Last, not first: Tailwind puts our own tokens in `@layer theme`, and the
 * host's arrive unlayered, but only a later rule wins between two unlayered
 * ones. The host's sheet carries no preflight, so appending it resets nothing.
 */
function applyTheme(css: string) {
  if (!css) return

  const style = document.getElementById("plaat-theme") ?? document.createElement("style")
  style.id = "plaat-theme"
  style.textContent = css
  if (!style.parentNode) document.head.append(style)
}

/**
 * Our half of the door. Everything the host does to the app arrives as one
 * message, so a press on a host-rendered control lands here rather than being
 * polled for, and app code hears it as an ordinary DOM event.
 */
const guest: Door & { hello: () => { appId: string } } = {
  hello: () => ({ appId }),

  emit: (message: Message) => {
    const { event, data } = message

    if (event === DEFINE_THEME) {
      const css = typeof data === "string" ? data : ""
      log("theme:", css.length, "bytes of css")
      return applyTheme(css)
    }

    if (event === SET_VIEW) {
      const { view } = (data ?? {}) as { view?: string }
      log("view:", view)
      if (view) void router.visit(`${BASE}/${view}`)
      return
    }

    if (event === ACTIVATE) {
      // `action` for a node's on* prop, `id` for a plain contributed entry.
      // `target` is the action's argument -- a contact's id, a search term.
      const { action, target, id } = (data ?? {}) as {
        action?: string
        target?: unknown
        id?: string
      }
      const name = action ?? id
      log("activate:", name, target)
      window.dispatchEvent(
        new CustomEvent("plaat:activate", { detail: { id: name, target } }),
      )
      return
    }

    log("message:", event)
    window.dispatchEvent(new CustomEvent("plaat:message", { detail: message }))
  },
}

let host: Comlink.Remote<Door> | undefined
const pending: Wire[] = []

/**
 * How app code configures the host: what is contributed is the app's business,
 * so pages call this and the channel lives here. Calls before the host is
 * paired are held rather than lost.
 */
function contribute(...extensions: Wire[]) {
  log("contribute:", extensions.map((wire) => wire.id), host ? "sending" : "holding")
  if (!host) {
    pending.push(...extensions)
    return
  }
  void host.emit({ event: CONTRIBUTE, data: extensions })
}

/** Anything else the app wants to tell the host. */
function emit(event: string, data?: unknown) {
  if (!host) return false
  void host.emit({ event, data })
  return true
}

window.plaat = { contribute, emit, hosted: false }

void pair().then((endpoint) => {
  // The channel itself is the credential: on web a private port the host
  // transferred, on native a bridge whose sender the host checks per message.
  // Both halves share it: Comlink keeps requests and replies apart, so
  // nothing has to be proxied -- which the native bridge could not carry
  // anyway, since it JSON-encodes every message.
  Comlink.expose(guest, endpoint)
  host = Comlink.wrap<Door>(endpoint)

  window.plaat.hosted = true
  // The app draws no sidebar of its own once a host is rendering one.
  window.dispatchEvent(new CustomEvent("plaat:hosted"))

  log("pair: channel open for", appId)
  if (pending.length) contribute(...pending.splice(0))
})

declare global {
  interface Window {
    // Present only inside a react-native-webview.
    ReactNativeWebView?: { postMessage: (message: string) => void }
    plaat: {
      contribute: (...extensions: Wire[]) => void
      /** Anything else to tell the host. False when not paired yet. */
      emit: (event: string, data?: unknown) => boolean
      /** True once a host has paired and is rendering our chrome. */
      hosted: boolean
    }
  }
}

// --------------------------------------------------------------- the router --

router.on("networkError", (event) => {
  console.error("inertia: network error", event.detail.error)
  toast.error("Could not reach the server", {
    description: event.detail.error?.message ?? "The request never completed.",
  })

  return false
})

router.on("httpException", (event) => {
  const { status, data } = event.detail.response
  const body = typeof data === "string" ? data.trim() : ""
  console.error("inertia: http", status, data)
  toast.error(`Server error (${status})`, {
    description: body && body.length <= 200 ? body : undefined,
  })

  return false
})

router.on("error", (event) => {
  const [first] = Object.values(event.detail.errors)

  if (first) {
    toast.error(String(first))
  }
})

const layoutsFor = (name: string) => {
  const segments = name.split("/")
  segments.pop()
  return segments
    .map((_, index) => [...segments.slice(0, index), "_layout"].join("/"))
    .concat([...segments, "_layout"].join("/"))
    .filter((layout) => layout in pages)
}

createInertiaApp({
  resolve: async (name) => {
    const key = pageKey(name)
    const page = pages[key]
    if (!page) throw new Error(`No __END__ template in app/(${key.split("/")[0]})/${name}.rb`)
    const module = await page()

    const layouts = await Promise.all(
      layoutsFor(key).map(async (layout) => (await pages[layout]!()).default),
    )

    if (layouts.length && module.default.layout === undefined) {
      module.default.layout = (child: React.ReactNode) =>
        layouts.reduceRight((inner, Layout) => <Layout>{inner}</Layout>, child)
    }

    return module.default
  },
  setup: ({ el, App, props }) =>
    createRoot(el!).render(
      <ThemeProvider>
        <App {...props} />
      </ThemeProvider>,
    ),
})
