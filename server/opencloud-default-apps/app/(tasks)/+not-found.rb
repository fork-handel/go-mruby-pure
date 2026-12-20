# frozen_string_literal: true

# /_apps/tasks/[...unmatched] — Not found
#
# Planify: src/Widgets/ErrorView.vala
#
# The catch-all for a URL under /_apps/tasks that matches no route — a case Planify has no equivalent of, so this page
# is the port's own and borrows src/Widgets/ErrorView.vala, the full-page error Planify shows for a failed sync: an HTTP
# status code picks the headline from ErrorView's own code-to-message table (404 being "The requested resource could not
# be found."), and the body carries the raw message.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Widgets/ErrorView.vala
#
#   <Adw.Bin>
#     <Gtk.Box>
#       <Adw.HeaderBar />
#       <Gtk.Image />
#       <Gtk.Label id="error_label" />
#       <Gtk.Label id="error_code_label" />
#       <Gtk.Frame>
#         <Gtk.Overlay>
#           <Gtk.ScrolledWindow>
#             <Gtk.TextView id="error_textview" />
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
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   empty-state-5
# reui    @reui/frame  @reui/code-block
# shadcn  empty  button  sonner
# note    empty-state-5's left column is the icon, headline, status code and Report issue
#         button; its preview panel takes the copyable message, @reui/code-block for the copy.
