import { router } from "@inertiajs/react"
import { RotateCw } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { DropdownMenuItem } from "@/components/ui/dropdown-menu"
import { xsrf } from "@/lib/utils"

const waitForBoot = async (attempts = 40) => {
  for (let i = 0; i < attempts; i++) {
    await new Promise((resolve) => setTimeout(resolve, 500))
    try {
      const response = await fetch("/up", { cache: "no-store" })
      if (response.ok) return true
    } catch {
    }
  }
  return false
}

export function ReloadButton() {
  const [busy, setBusy] = useState(false)

  const label = busy ? "Reloading…" : "Reload Ruby"

  return (
    <DropdownMenuItem
      closeOnClick={false}
      disabled={busy}
      onClick={async () => {
        setBusy(true)

        let answered: Response | null = null
        try {
          answered = await fetch("/reload", {
            method: "POST",
            headers: { "X-XSRF-TOKEN": xsrf() },
          })
        } catch {
        }

        if (answered && !answered.ok) {
          toast.error(
            answered.status === 404 || answered.status === 403
              ? "This server has no /reload yet — restart it once by hand to pick it up"
              : `Reload refused (${answered.status})`,
          )
          setBusy(false)
          return
        }

        if (await waitForBoot()) {
          toast.success("Ruby reloaded")
          router.reload()
        } else {
          toast.error("Server did not come back — check its output")
        }
        setBusy(false)
      }}
    >
      <RotateCw className={busy ? "animate-spin" : undefined} aria-hidden="true" />
      {label}
    </DropdownMenuItem>
  )
}
