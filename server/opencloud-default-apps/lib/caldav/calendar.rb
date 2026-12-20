# frozen_string_literal: true

require "icalendar"
require "securerandom"
require "time"

require_relative "../dav"
require_relative "event"

module CalDAV
  # One REPORT asking for calendar-data over a time range, so a month of
  # events is one request and each arrives with the etag the multistatus
  # carried.
  class Events < DAV::Multistatus
    include Enumerable

    CALENDAR_DATA = :"calendar-data"

    GETETAG = :getetag

    # The range is the server's filter rather than ours: a recurring event is
    # expanded by the server only if asked, so this takes what matches and the
    # view expands the rule it carries.
    def self.query(from, to)
      <<~XML
        <?xml version="1.0" encoding="utf-8"?>
        <cal:calendar-query xmlns="DAV:" xmlns:cal="urn:ietf:params:xml:ns:caldav">
          <prop>
            <getetag/>
            <cal:calendar-data/>
          </prop>
          <cal:filter>
            <cal:comp-filter name="VCALENDAR">
              <cal:comp-filter name="VEVENT">
                <cal:time-range start="#{from}" end="#{to}"/>
              </cal:comp-filter>
            </cal:comp-filter>
          </cal:filter>
        </cal:calendar-query>
      XML
    end

    def each(&block)
      if block
        self.responses.each do |response|
          event = self.event_for(response)

          block.call(event) if event
        end
      else
        self.to_enum(:each)
      end
    end

    def event_for(response)
      data = response.dig(:properties, CALENDAR_DATA)

      return nil if data.nil? || data.empty?

      parsed = ::Icalendar::Calendar.parse(data).first

      return nil if parsed.nil? || parsed.events.empty?

      Event.new(
        @resource.with(path: response[:href], parameters: nil, merge: false),
        value: parsed,
        metadata: ::Protocol::HTTP::Headers[[["etag", response.dig(:properties, GETETAG).to_s]]],
      )
    end
  end

  class Calendars < DAV::Multistatus
    include Enumerable

    DISPLAYNAME = :displayname

    RESOURCETYPE = :resourcetype

    COLOR = :"calendar-color"

    CALENDAR = "calendar"

    PROPERTIES = <<~XML
      <?xml version="1.0" encoding="utf-8"?>
      <propfind xmlns="DAV:" xmlns:ical="http://apple.com/ns/ical/">
        <prop>
          <displayname/>
          <resourcetype/>
          <ical:calendar-color/>
        </prop>
      </propfind>
    XML

    def each(&block)
      if block
        self.responses.each do |response|
          next unless Array(response.dig(:properties, RESOURCETYPE)).include?(CALENDAR)

          block.call(
            href: response[:href],
            name: ::File.basename(response[:href].to_s.chomp("/")),
            display_name: response.dig(:properties, DISPLAYNAME),
            color: response.dig(:properties, COLOR),
          )
        end
      else
        self.to_enum(:each)
      end
    end
  end

  class Calendar
    include DAV::Submit

    DEFAULT = "default"

    ICS = ".ics"

    UID = "UID"

    def self.for(parent, user, name = DEFAULT)
      self.new(
        parent.with(path: "calendars/" + DAV.escape(user) + "/" + DAV.escape(name) + "/"),
        user,
        name,
      )
    end

    def initialize(resource, user, name)
      @resource = resource
      @user = user
      @name = name
    end

    attr :resource

    attr :user

    attr :name

    # Whole days, because a month view asks for the month it is showing and
    # the server compares against the event's own range.
    def events(from:, to:)
      self.with_retry do
        Events.report(@resource, Events.query(self.stamp(from), self.stamp(to)))
      end
    end

    def event(name) = Event.new(self.event_resource(name))

    def create(calendar, name: nil)
      name ||= Array(calendar.events).first&.uid.to_s
      name = ::SecureRandom.uuid if name.empty?

      self.submit(Event, self.event_resource(name), calendar)
    end

    def event_resource(name)
      @resource.with(path: DAV.escape(name) + ICS, parameters: nil, merge: false)
    end

    # CalDAV wants UTC basic format: 20261020T000000Z.
    def stamp(moment) = moment.to_time.utc.strftime("%Y%m%dT%H%M%SZ")
  end
end
