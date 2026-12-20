# frozen_string_literal: true

# /_apps/tasks/about — About Planify [modal]
#
# Planify: src/MainWindow.vala (about_dialog)
#
# Credits and version, all of it static: the dialog is built from the appdata metainfo at
# runtime (release notes, description, licence come from there) and then has its app icon,
# app name "Planify", developer "Alain", designers, website and issue URL set in code — a
# development build gets a bare dialog with only those code-set fields.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/MainWindow.vala (about_dialog)
#
#   <Adw.AboutDialog />
#
#
# ── ReUI ──────────────────────────────────────────────────────────────────
#
# block   -
# reui    @reui/frame
# shadcn  dialog  item  badge  separator  button  scroll-area
# note    nothing in the catalog is an about/credits surface; static copy only — version as a
#         `badge`, developer/designer/links as `item` rows, release notes in a `scroll-area`.
