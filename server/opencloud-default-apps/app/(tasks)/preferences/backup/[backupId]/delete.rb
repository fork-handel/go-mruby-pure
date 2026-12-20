# frozen_string_literal: true

# /_apps/tasks/preferences/backup/[backupId]/delete — Delete the backup [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (BackupRow delete), src/Services/BackupManager.vala
#
# The confirmation behind a backup row's Delete menu item (`BackupManager.delete_backup`): an alert
# for the one backup whose row menu was used, which on confirm unlinks that file from the backups
# directory and makes the row slide away.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Services/BackupManager.vala
#
#   <Adw.AlertDialog>
#     heading: "Delete Backup"
#     body: "This can not be undone"
#     responses: "cancel" -> "Cancel", "delete" -> "Delete" (destructive)
#   </Adw.AlertDialog>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    Destructive confirm raised from one backup row's Delete menu item; on confirm the row slides away.
