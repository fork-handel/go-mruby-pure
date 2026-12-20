import { Form } from "@inertiajs/react"
import type { ComponentProps, ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export default function EngineAction({
  action,
  title,
  description,
  confirmLabel = "Confirm",
  fields,
  children,
  variant = "outline",
  size = "sm",
  destructive,
}: {
  action: { url: string; method: "post" }
  title: string
  description: ReactNode
  confirmLabel?: string
  fields?: Record<string, string | number>
  children: ReactNode
  variant?: ComponentProps<typeof Button>["variant"]
  size?: ComponentProps<typeof Button>["size"]
  destructive?: boolean
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={
          <Button variant={destructive ? "destructive" : variant} size={size}>
            {children}
          </Button>
        }
      />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>

        <Form action={action}>
          {({ processing }) => (
            <>
              {Object.entries(fields ?? {}).map(([name, value]) => (
                <input key={name} type="hidden" name={name} value={value} />
              ))}
              <AlertDialogFooter>
                <AlertDialogCancel disabled={processing}>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  type="submit"
                  variant={destructive ? "destructive" : "default"}
                  disabled={processing}
                >
                  {processing && <Spinner />}
                  {confirmLabel}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </Form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
