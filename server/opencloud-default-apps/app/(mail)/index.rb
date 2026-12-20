# frozen_string_literal: true

# /_apps/mail — Mail
#
# There is no mailbox to read yet: the fleet's own server was stalwart, which
# the groupware service spoke JMAP to and which this machine no longer runs.
# So this says so rather than showing an empty inbox that looks like one.
#
# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells
# exactly "/_apps/mail" and `get "//"` spells "/_apps/mail/", which is what
# the iframe url ends with.
inbox = lambda { render("index") }

get("/", &inbox)
get("//", &inbox)

__END__

import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty"
import { Mail } from "lucide-react"

export default function Index() {
  return (
    <Empty className="h-full">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Mail />
        </EmptyMedia>
        <EmptyTitle>No mail server</EmptyTitle>
        <EmptyDescription>
          This app has no mailbox to read: the fleet runs no mail server yet.
        </EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
