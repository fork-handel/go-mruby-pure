# frozen_string_literal: true

# /_apps/tasks/projects/new/source — Choose a Source [modal]
#
# Planify: src/Dialogs/Project.vala (sources_page), src/Layouts/SidebarSourceRow.vala
#
# The "Sources" page the new-project dialog pushes when its Source row is activated (reachable only
# when `backend_picker` was set): one radio row per `Services.Store.sources` entry that is visible,
# the project's current `source_id` deciding which is checked, and choosing one rewrites the Source
# row's label, re-evaluates whether the Deck board toggle is revealed (Nextcloud CalDAV with Deck
# enabled), then pops back to the dialog — src/Layouts/SidebarSourceRow.vala is the other way in,
# the per-source sidebar group whose "+" opens the dialog with that source already chosen and the
# picker suppressed.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Project.vala
#
#   <Adw.NavigationPage id="sources_page">
#     <Adw.ToolbarView>
#       <Adw.HeaderBar />
#       <Adw.Clamp slot="content">
#         <Adw.PreferencesGroup id="sources_group">
#           <Adw.ActionRow>
#             <Gtk.CheckButton slot="suffix" />
#           </Adw.ActionRow>
#         </Adw.PreferencesGroup>
#       </Adw.Clamp>
#     </Adw.ToolbarView>
#   </Adw.NavigationPage>
#
# src/Layouts/SidebarSourceRow.vala
#
#   <Gtk.ListBoxRow>
#     <Gtk.Revealer id="main_revealer">
#       <HeaderItem id="group">
#         <SyncButton slot="widget-end" />
#         <Gtk.Button slot="widget-end" />
#         <ProjectRow />
#       </HeaderItem>
#     </Gtk.Revealer>
#   </Gtk.ListBoxRow>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    @reui/frame
# shadcn  radio-group  item  field  button
# note    Only the pushed Sources page of the new-project dialog: one radio `item` per visible source,
#         picking one pops back and re-evaluates the Deck toggle. Dialog chrome stays in new.rb.
