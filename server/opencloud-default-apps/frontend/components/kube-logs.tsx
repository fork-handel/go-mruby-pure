import { useMemo } from "react"

import {
  ansiToLines,
  CodeBlock,
  CodeBlockCopyButton,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/reui/code-block/code-block"
import { useLogStream } from "@/hooks/use-log-stream"
import { adminApiKubeLogsPath } from "@/routes"

export function KubeLogs({
  gvr,
  name,
  namespace,
  container,
  previous,
  title,
  empty = "(no output yet)",
  className,
}: {
  gvr: string
  name: string
  namespace?: string
  container?: string
  previous?: boolean
  title?: string
  empty?: string
  className?: string
}) {
  const url = useMemo(
    () =>
      adminApiKubeLogsPath({
        r: gvr,
        name,
        ns: namespace,
        container,
        previous: previous ? "true" : undefined,
      }).url,
    [gvr, name, namespace, container, previous]
  )

  const { text, live } = useLogStream(url)

  const lines = useMemo(() => ansiToLines(text || empty), [text, empty])

  return (
    <div className={`dark w-full ${className ?? ""}`}>
      <CodeBlock lines={lines} streaming={live} label={`${name} logs`}>
        <CodeBlockHeader>
          <CodeBlockTitle>{title ?? name}</CodeBlockTitle>
          {live && (
            <span className="text-muted-foreground ms-3 text-xs" aria-live="off">
              streaming
            </span>
          )}
          <CodeBlockCopyButton className="ml-auto" />
        </CodeBlockHeader>
      </CodeBlock>
    </div>
  )
}
