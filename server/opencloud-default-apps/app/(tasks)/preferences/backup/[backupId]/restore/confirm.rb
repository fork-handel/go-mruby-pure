# frozen_string_literal: true

# /_apps/tasks/preferences/backup/[backupId]/restore/confirm — Restore backup? [modal]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (ImportView confirm AlertDialog)
#
# The confirmation the Restore Backup page's `confirm_button` raises before
# `BackupManager.patch_backup` runs (the `Adw.AlertDialog` in `ImportView`): a destructive
# restore/cancel choice, shown for whichever backup the Restore page is on.
# ── Planify's widget tree ──────────────────────────────────────────────────
#
# src/Dialogs/Preferences/Pages/Backup.vala
#
#   <Adw.AlertDialog>
#     heading: "Restore backup"
#     body: "Are you sure you want to continue? This operation will delete your current data and
#            replace it with the backup data."
#     responses: "cancel" -> "Cancel", "restore" -> "Restore Backup" (destructive)
#   </Adw.AlertDialog>
#
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  alert-dialog
# note    Destructive restore/cancel confirm for the backup the restore page is on; replaces all current data.
