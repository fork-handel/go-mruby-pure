# frozen_string_literal: true

# /_apps/tasks/error — Error [modal]
#
# Planify: src/Dialogs/ErrorDialog.vala, src/Widgets/ErrorView.vala, src/MainWindow.vala (error_db_page)
#
# A failed request shown in full: the HTTP status code handed to the dialog picks the
# canned sentence (400/401/403/404/410/429/500/503, anything else "Unknown error"), and
# the raw server response goes in the copyable text view underneath.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/ErrorDialog.vala
#
#   <Adw.Dialog>
#     <ErrorView slot="child" />
#   </Adw.Dialog>
#
# src/Widgets/ErrorView.vala
#
#   <Adw.Bin>
#     <Gtk.Box slot="child">
#       <Adw.HeaderBar />
#       <Gtk.Image />
#       <Gtk.Label id="error_label" />
#       <Gtk.Label id="error_code_label" />
#       <Gtk.Frame>
#         <Gtk.Overlay slot="child">
#           <Gtk.ScrolledWindow slot="child">
#             <Gtk.TextView id="error_textview" slot="child" />
#           </Gtk.ScrolledWindow>
#           <Gtk.Button id="copy_button" slot="overlay" />
#         </Gtk.Overlay>
#       </Gtk.Frame>
#       <Gtk.Label />
#       <Gtk.Box>
#         <Gtk.Button id="issue_button" />
#       </Gtk.Box>
#     </Gtk.Box>
#   </Adw.Bin>
#
# src/MainWindow.vala (error_db_page)
#
#   <Adw.ToolbarView>
#     <Adw.HeaderBar />
#     <Gtk.Box slot="content">
#       <Adw.StatusPage />
#       <Gtk.Button />
#     </Gtk.Box>
#   </Adw.ToolbarView>
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    @reui/frame  @reui/code-block
# shadcn  dialog  empty  button  sonner  scroll-area
# note    no error-dialog block in the catalog, so the ErrorView body is composed directly:
#         `empty` for the canned sentence, @reui/code-block for the copyable response.
