import { FitAddon } from "@xterm/addon-fit"
import { Terminal } from "@xterm/xterm"
import "@xterm/xterm/css/xterm.css"
import { useEffect, useRef, useState } from "react"

import { adminApiKubeShellPath } from "@/routes"

type Status = "connecting" | "open" | "closed"

export function KubeShell({
  gvr,
  name,
  namespace,
  container,
}: {
  gvr: string
  name: string
  namespace?: string
  container?: string
}) {
  const host = useRef<HTMLDivElement>(null)
  const [status, setStatus] = useState<Status>("connecting")

  useEffect(() => {
    const element = host.current
    if (!element) return

    const term = new Terminal({
      convertEol: false,
      cursorBlink: true,
      fontFamily:
        'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
      fontSize: 13,
      theme: { background: "#09090b", foreground: "#e4e4e7", cursor: "#e4e4e7" },
    })
    const fit = new FitAddon()
    term.loadAddon(fit)
    term.open(element)
    fit.fit()

    const url = new URL(
      adminApiKubeShellPath({
        r: gvr,
        name,
        ns: namespace,
        container,
      }).url,
      window.location.href,
    )
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:"

    const socket = new WebSocket(url)
    socket.binaryType = "arraybuffer"
    const decoder = new TextDecoder()
    const send = (payload: object) => {
      if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(payload))
    }

    socket.onopen = () => {
      setStatus("open")
      send({ type: "resize", cols: term.cols, rows: term.rows })
      term.focus()
    }
    socket.onmessage = (event) =>
      term.write(
        typeof event.data === "string" ? event.data : decoder.decode(event.data, { stream: true }),
      )
    socket.onclose = () => {
      setStatus("closed")
      term.write("\r\n\x1b[2m[session ended]\x1b[0m\r\n")
    }
    socket.onerror = () => setStatus("closed")

    term.onData((data) => send({ type: "input", data }))

    const observer = new ResizeObserver(() => {
      fit.fit()
      send({ type: "resize", cols: term.cols, rows: term.rows })
    })
    observer.observe(element)

    return () => {
      observer.disconnect()
      socket.close()
      term.dispose()
    }
  }, [gvr, name, namespace, container])

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-2">
      <div className="text-muted-foreground flex items-center gap-2 text-xs">
        <span
          className={`size-2 rounded-full ${
            status === "open"
              ? "bg-emerald-500"
              : status === "connecting"
                ? "bg-amber-500"
                : "bg-muted-foreground"
          }`}
          aria-hidden="true"
        />
        <span>{status === "open" ? `shell on ${name}` : status}</span>
        {container && <span className="font-mono">{container}</span>}
      </div>

      {/* xterm measures its host, so the host needs a real height rather than
          one that depends on the terminal it contains. */}
      <div
        ref={host}
        role="application"
        aria-label={`Shell on ${name}`}
        className="min-h-0 flex-1 overflow-hidden rounded-md border bg-[#09090b] p-2"
      />
    </div>
  )
}
