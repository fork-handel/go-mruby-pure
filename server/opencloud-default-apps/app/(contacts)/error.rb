# frozen_string_literal: true

# /_apps/contacts/error — Something Went Wrong
#
# Contacts: -
#
# No upstream: GTK logs a warning and carries on, a browser needs a page.
#
# No widget tree: nothing upstream renders this. It is the 500 page for a
# failed load or a failed write -- what GTK would answer with a warning on
# stderr and a pane that stays as it was.
