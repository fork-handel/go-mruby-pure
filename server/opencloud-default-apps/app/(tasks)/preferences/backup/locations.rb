# frozen_string_literal: true

# /_apps/tasks/preferences/backup/locations — Add or remove an extra backup location [action]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (add_folder_button, ExtraFolderRow trash — the backup-extra-folders
# setting; a native folder picker has no web analogue, so this takes a path)
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    No UI: the Add Folder button and each ExtraFolderRow trash post/delete here; takes a typed path, not a folder
#         picker.
