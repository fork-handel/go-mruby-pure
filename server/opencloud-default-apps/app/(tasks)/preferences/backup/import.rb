# frozen_string_literal: true

# /_apps/tasks/preferences/backup/import — Import a Backup [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (Import Backup button, file chooser)
#
# The Backups page's "Import Backup" button (`import_button` in `Dialogs.Preferences.Pages.Backup`):
# it opens a file chooser filtered to Planify's own .json backups, parses the chosen file with
# `Objects.Backup.from_file`, and whether `backup.valid ()` passes decides whether the Restore page
# is pushed or an "invalid file" toast is shown instead.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Backup.vala
#
#   <Gtk.Button id="import_button" />
#
#   <Gtk.FileDialog>
#     <Gtk.FileFilter />
#   </Gtk.FileDialog>
#
#   <Adw.Toast />
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  dialog  field  button  attachment  sonner
# note    No native file chooser on the web: an upload field (`attachment` as the drop target) takes the .json,
#         and a backup that fails validation answers with a `sonner` toast instead of pushing restore.
