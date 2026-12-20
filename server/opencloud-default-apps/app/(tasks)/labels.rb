# frozen_string_literal: true

# /_apps/tasks/labels — Labels
#
# Planify: src/Views/Label/Labels.vala, src/Views/Label/LabelSourceRow.vala, core/Objects/Filters/Labels.vala,
# src/Layouts/LabelRow.vala
#
# Every label the user has, grouped by the account it lives in: each source contributes
# one collapsible group listing its labels with the count of tasks carrying each, and the
# "labels-show-active-only" setting in the view-option menu decides whether labels with no
# tasks in an active project are filtered out. core/Objects/Filters/Labels.vala draws no
# widgets — it is the model behind the title, supplying the view's name, its tag icon, its
# theme colour and the count of tasks that carry any label at all.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Views/Label/Labels.vala
#
#   <Adw.Bin>
#     <Adw.ToolbarView>
#       <HeaderBar id="headerbar">
#         <Gtk.MenuButton>
#           <Gtk.Popover>
#             <Gtk.Box>
#               <ContextMenu.MenuSwitch />
#             </Gtk.Box>
#           </Gtk.Popover>
#         </Gtk.MenuButton>
#       </HeaderBar>
#       <Gtk.Overlay slot="content">
#         <Gtk.ScrolledWindow>
#           <Adw.Clamp>
#             <Gtk.Box>
#               <Gtk.Box>
#                 <Gtk.Image id="title_icon" />
#                 <Gtk.Label id="title_label" />
#               </Gtk.Box>
#               <Gtk.ListBox id="sources_listbox">
#                 <LabelSourceRow />
#               </Gtk.ListBox>
#             </Gtk.Box>
#           </Adw.Clamp>
#         </Gtk.ScrolledWindow>
#         <MagicButton slot="overlay" />
#       </Gtk.Overlay>
#     </Adw.ToolbarView>
#   </Adw.Bin>
#
# src/Views/Label/LabelSourceRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <HeaderItem id="group">
#         <Gtk.Button slot="widget-end" />
#         <LabelRow />
#       </HeaderItem>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
# src/Layouts/LabelRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <ReorderChild id="reorder">
#         <Gtk.Box id="handle_grid">
#           <Gtk.Image id="widget_color" />
#           <Gtk.Label id="name_label" />
#           <Gtk.Revealer id="count_revealer">
#             <Gtk.Label id="count_label" />
#           </Gtk.Revealer>
#           <Gtk.Box>
#             <Gtk.MenuButton>
#               <Gtk.Popover>
#                 <Gtk.Box>
#                   <ContextMenu.MenuItem />
#                   <ContextMenu.MenuSeparator />
#                   <ContextMenu.MenuItem />
#                 </Gtk.Box>
#               </Gtk.Popover>
#             </Gtk.MenuButton>
#             <LoadingButton />
#           </Gtk.Box>
#         </Gtk.Box>
#       </ReorderChild>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ────────────────────────────────────────────────────
#
# block   data-grid-editing-1
# reui    @reui/sortable  @reui/color-picker  @reui/icon-stack
# shadcn  item  field  input  popover  badge  collapsible  dropdown-menu  switch  empty  button  spinner
# note    one Collapsible per source wrapping the block's sortable rows: colour swatch, name,
#         count badge, row dropdown-menu. The view-option popover is a single switch for
#         labels-show-active-only; drag-end posts labels/order, empty covers a source with no labels.

get "/" do
  client = VIKUNJA.authenticated(VIKUNJA_TOKEN.empty? ? opencloud_access_token : VIKUNJA_TOKEN)

  labels = client.labels.take(50).map do |label|
    {id: label.id, title: label.title, color: label.hex_color.to_s}
  end

  render("labels", labels: labels)
end

__END__

import { Head } from "@inertiajs/react"
import { Tags } from "lucide-react"

import { Badge } from "@/components/reui/badge"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"

type Label = { id: number; title: string; color: string }

export default function Labels({ labels }: { labels: Label[] }) {
  return (
    <main className="flex min-h-0 flex-1 flex-col">
      <Head title="Labels" />

      <div className="mx-auto w-full max-w-3xl flex-1 p-6">
        {labels.length === 0 ? (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Tags />
              </EmptyMedia>
              <EmptyTitle>No labels</EmptyTitle>
              <EmptyDescription>Nothing in this Vikunja has a label yet.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex flex-wrap gap-2">
            {labels.map((label) => (
              <Badge
                key={label.id}
                variant="secondary"
                style={label.color ? { backgroundColor: `#${label.color}` } : undefined}
              >
                {label.title}
              </Badge>
            ))}
          </div>
        )}
      </div>
    </main>
  )
}
