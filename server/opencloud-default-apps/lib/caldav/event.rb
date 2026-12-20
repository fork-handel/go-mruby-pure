# frozen_string_literal: true

require "async/rest/representation"
require "icalendar"

require_relative "../dav/submit"
require_relative "wrapper"

module CalDAV
  # One VEVENT, as gnome-calendar reads one. The value is the VCALENDAR the
  # server stored, because that is what a client PUTs back.
  class Event < Async::REST::Representation[ICalendar]
    include DAV::Submit

    IF_MATCH = "if-match"

    ICS = ".ics"

    def vevent = Array(self.value&.events).first

    def uid = self.vevent&.uid.to_s

    def summary = self.vevent&.summary.to_s

    def description = self.vevent&.description.to_s

    def location = self.vevent&.location.to_s

    # A DATE rather than a DATE-TIME is how iCalendar spells an all day event,
    # and the two are not the same value class.
    def all_day? = self.vevent&.dtstart.is_a?(::Icalendar::Values::Date)

    def starts_at = self.moment(self.vevent&.dtstart)

    def ends_at = self.moment(self.vevent&.dtend)

    def recurrence = Array(self.vevent&.rrule).map(&:value_ical)

    def recurring? = !self.recurrence.empty?

    def etag = self.metadata["etag"]

    def href = @resource.reference.path

    def name = ::File.basename(self.href.to_s, ICS)

    def update(calendar) = self.submit(Event, self.conditional, calendar)

    def delete = self.discard(Event, self.conditional)

    def conditional
      if etag = self.etag
        @resource.with(headers: {IF_MATCH => etag.to_s})
      else
        @resource
      end
    end

    # The event as data, in the parser's own spelling: nothing renamed and nothing derived.
    def to_h
      {
        name: self.name,
        uid: self.uid,
        summary: self.summary,
        description: self.description,
        location: self.location,
        starts_at: self.starts_at,
        ends_at: self.ends_at,
        all_day: self.all_day?,
        recurrence: self.recurrence
      }
    end

    def deconstruct_keys(keys)
      {uid: self.uid, summary: self.summary, starts_at: self.starts_at, all_day: self.all_day?}
    end

    # ISO 8601, which is what a browser parses back into a Date.
    def moment(value)
      return nil if value.nil?

      value.respond_to?(:to_time) ? value.to_time.iso8601 : value.to_s
    end
  end
end
