# frozen_string_literal: true

# /_apps/calendar — Calendar
#
# Every event in the window around the anchor date, from every calendar the
# user has. One REPORT per calendar, which is what CalDAV offers: the filter
# is server side, so a month costs one request a calendar rather than one an
# event.
# Two patterns, because FileBased.join strips a lone "/": `get "/"` spells
# exactly "/_apps/calendar" and `get "//"` spells "/_apps/calendar/", which is
# what the iframe url ends with. Same reason as app/(tasks)/index.rb.
view = lambda do
  anchor = Date.today

  begin
    anchor = Date.parse(params["date"].to_s)
  rescue StandardError
    nil
  end

  # A month view shows the days either side of the month it names, so the window is generous rather than exact.
  from = anchor - 45
  to = anchor + 45

  user = dav_user
  client = CALDAV.authenticated(user, dav_password(user))

  events = client.calendars(user).flat_map do |calendar|
    client.calendar(user, calendar[:name]).events(from: from, to: to).map do |event|
      event.to_h.merge(calendar: calendar[:name])
    end
  end

  render("index", events: events, anchor: anchor.to_s, from: from.to_s, to: to.to_s)
end

get("/", &view)
get("//", &view)

__END__

export { CalendarView as default } from "@/components/calendar/calendar-view"
