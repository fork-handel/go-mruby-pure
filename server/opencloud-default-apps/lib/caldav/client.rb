# frozen_string_literal: true

require "async/rest/resource"

require_relative "../dav"
require_relative "calendar"
require_relative "event"

module CalDAV
  class Client < Async::REST::Resource
    ENDPOINT = Async::HTTP::Endpoint.parse(ENV.fetch("CALDAV_URL", "http://127.0.0.1:9410/dav.php/"))

    include DAV::Submit

    def authenticated(username, password)
      self.with(headers: {"authorization" => "Basic " + [username.to_s + ":" + password.to_s].pack("m0")})
    end

    def calendar(user, name = Calendar::DEFAULT) = Calendar.for(self, user, name)

    def calendars(user)
      self.with_retry do
        Calendars.propfind(self.home_resource(user), Calendars::PROPERTIES)
      end
    end

    def home_resource(user)
      self.with(path: "calendars/" + DAV.escape(user) + "/")
    end
  end
end
