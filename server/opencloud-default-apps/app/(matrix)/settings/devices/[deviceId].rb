# frozen_string_literal: true

# Comparing the fingerprint out of band is what verification
# automates -- showing it is the manual fallback.

# Both come from GET /devices, which is the only place the homeserver reports
# them, so they are blank until that has been fetched at least once.
