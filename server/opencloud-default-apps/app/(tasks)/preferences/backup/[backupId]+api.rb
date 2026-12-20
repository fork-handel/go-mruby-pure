# frozen_string_literal: true

# /_apps/tasks/preferences/backup/[backupId] — Backup file download [api]
#
# Planify: src/Dialogs/Preferences/Pages/Backup.vala (BackupRow download), src/Objects/Backup.vala
#
# The Download item in a backup row's context menu, which in Planify is `BackupManager.save_file_as`
# — a Gtk.FileDialog save rather than a page, so there is no widget tree here.
#
# A backup is a single pretty-printed JSON document written by Services.BackupExporter: a version, a
# date, a settings object (carrying local-inbox-project-id) and flat arrays of sources, labels,
# projects, sections and items. BackupManager.create_backup writes it into
# $XDG_DATA_HOME/io.github.alainm23.planify/backups as "Planify backup %Y-%m-%d_%H-%M-%S.json", and
# copy_to_extra_folders then duplicates that file into each configured extra location.
# Download hands back the bytes of that stored file under the same generated filename (Planify's
# save dialog pre-fills it and forces a .json suffix).
#
# ── ReUI ─────────────────────────────────────────────────────────────────
#
# block   -
# reui    -
# shadcn  -
# note    No UI: answers with the stored backup JSON bytes under its generated filename, from the row's Download menu
#         item.
