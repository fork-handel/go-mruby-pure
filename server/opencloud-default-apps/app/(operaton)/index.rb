# frozen_string_literal: true

# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells
# exactly "/_apps/operaton" and `get "//"` spells "/_apps/operaton/", which is what
# the iframe url ends with. Same reason as app/(tasks)/index.rb.
area = lambda { render("index", area: "operaton") }

get("/", &area)
get("//", &area)

__END__

import { Head } from "@inertiajs/react"

export default function Index({ area }: { area: string }) {
  return (
    <main className="p-6">
      <Head title={area} />

      <h1 className="text-xl font-semibold">{area}</h1>
    </main>
  )
}
