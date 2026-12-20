# frozen_string_literal: true

# ── Planify's widget tree ──────────────────────────────────────────────────
#
# Planify has no home view of its own: on startup `go_homepage` reads the
# `home-view` setting and emits `pane_selected` for it, so the root URL is a redirect to
# one of the filter or project views rather than a page. A `project-<id>` value selects
# that project, anything else is a filter view id (`inbox` by default), and the inbox id
# itself resolves through `add_inbox_view` to the project named by the
# `local-inbox-project-id` setting — which is why the inbox is a project view, not a
# filter view, and why changing that setting evicts and rebuilds the view.
#
# src/MainWindow.vala
#
#   <Adw.ViewStack id="views_stack">
#     <Project />
#     <Today />
#     <Scheduled />
#     <Labels />
#     <Label />
#     <Filter />
#   </Adw.ViewStack>
#
# The named children `views_stack` can hold: `add_project_view` adds a Views.Project under
# the project's own view id (the inbox included), `add_today_view` / `add_scheduled_view` /
# `add_labels_view` / `add_label_view` add their one view each, and `add_priority_view` and
# `add_filter_view` add a Views.Filter per filter object. The stack is a cache — at most two
# project views are kept and the rest are evicted on a timeout — so arriving here only ever
# makes the one view the setting names visible.
#

#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    no UI: reads the home-view setting and redirects to the filter or project route.

# Sinatra's `redirect` helper recurses to a SystemStackError under the
# Protocol::Rack adapter, so the Location header is set directly.
#
# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells
# exactly "/_apps/tasks" and `get "//"` spells "/_apps/tasks/". A proxy or a
# browser will produce either, and only the first is the router's own idea of
# the root.
home = lambda do
  status(303)
  headers("location" => "#{BASE_PATH}/inbox")
  ""
end

get("/", &home)
get("//", &home)
