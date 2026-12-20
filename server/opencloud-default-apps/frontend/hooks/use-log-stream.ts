import { useEffect, useState } from "react"

export function useLogStream(url: string | null): { text: string; live: boolean } {
  const [text, setText] = useState("")
  const [live, setLive] = useState(false)

  useEffect(() => {
    setText("")
    if (!url) {
      setLive(false)
      return
    }

    const source = new EventSource(url)
    setLive(true)

    let buffer: string[] = []
    let timer: number | undefined

    const flush = () => {
      timer = undefined
      if (buffer.length === 0) return
      const chunk = buffer.join("\n")
      buffer = []
      setText((prev) => (prev ? `${prev}\n${chunk}` : chunk))
    }

    source.onmessage = (event) => {
      buffer.push(event.data)
      timer ??= window.setTimeout(flush, 250)
    }

    source.addEventListener("end", () => {
      source.close()
      flush()
      setLive(false)
    })

    return () => {
      if (timer !== undefined) window.clearTimeout(timer)
      source.close()
      setLive(false)
    }
  }, [url])

  return { text, live }
}
