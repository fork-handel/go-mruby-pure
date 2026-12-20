# frozen_string_literal: true

# <mount> — what this is
#
# Nothing a user navigates to. A WOPI client is only ever reached through an action URL its own
# discovery document advertised, so the only thing worth saying here is which host endpoint to
# point at it and what it claims to open -- which is the first thing anyone wiring one up has
# to find out, and otherwise means reading the XML.

# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells exactly the mount
# and `get "//"` spells the mount with its trailing slash, which is what a browser sends.
page = lambda do
  render("index",
    discovery: "#{origin}/hosting/discovery",
    apps: Wopi::App::CATALOGUE.transform_values{|app| app.fetch(:extensions).keys})
end

get("/", &page)
get("//", &page)

__END__

export default function Index({
  discovery,
  apps,
}: {
  discovery: string
  apps: Record<string, string[]>
}) {
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 p-10 text-sm">
      <div>
        <h1 className="text-lg font-semibold">Operaton Modeler</h1>
        <p className="text-muted-foreground">
          A WOPI client. A host opens a file in it; there is nothing to open from here.
        </p>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">Discovery</span>
        <code className="bg-muted rounded px-2 py-1 font-mono text-xs">{discovery}</code>
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-muted-foreground text-xs uppercase tracking-wide">Opens</span>
        {Object.entries(apps).map(([name, extensions]) => (
          <div key={name} className="flex gap-2">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground font-mono">
              {extensions.map((extension) => `.${extension}`).join(" ")}
            </span>
          </div>
        ))}
      </div>
    </main>
  )
}
