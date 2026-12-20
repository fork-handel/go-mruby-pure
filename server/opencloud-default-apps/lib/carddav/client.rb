# frozen_string_literal: true

require "async/rest/resource"

require_relative "address_book"
require_relative "card"
require_relative "error"
require_relative "escape"
require_relative "representation"
require_relative "submit"

module CardDAV
  class Client < Async::REST::Resource
    ENDPOINT = Async::HTTP::Endpoint.parse(ENV.fetch("CARDDAV_URL", "http://127.0.0.1:9410/dav.php/"))

    include Submit

    def authenticated(username, password)
      with(headers: {"authorization" => "Basic #{["#{username}:#{password}"].pack("m0")}"})
    end

    def address_book(user, name = AddressBook::DEFAULT) = AddressBook.for(self, user, name)

    def address_books(user)
      with_retry do
        AddressBooks.propfind(home_resource(user), AddressBooks::PROPERTIES)
      end
    end

    def home_resource(user)
      with(path: "addressbooks/#{CardDAV.escape(user)}/")
    end
  end
end
