import { use, useEffect, useRef } from "react"

export function useDeferred<T>(value: T | undefined): T {
  const pending = useRef<{ promise: Promise<T>; resolve: (value: T) => void } | null>(null)

  if (pending.current === null) {
    let resolve!: (value: T) => void
    const promise = new Promise<T>((settle) => {
      resolve = settle
    })

    pending.current = { promise, resolve }
  }

  useEffect(() => {
    if (value !== undefined) {
      pending.current?.resolve(value)
    }
  }, [value])

  return value === undefined ? use(pending.current.promise) : value
}
