# frozen_string_literal: true

require "securerandom"
require "vcard"

require_relative "card"
require_relative "escape"
require_relative "representation"
require_relative "submit"

module CardDAV
  # One REPORT asking for address-data, so a list of N contacts is one request and every card arrives with the etag the multistatus carried.
  class Cards < DAV::Multistatus
    include Enumerable

    ADDRESS_DATA = :"address-data"

    GETETAG = :getetag

    QUERY = <<~XML
      <?xml version="1.0" encoding="utf-8"?>
      <card:addressbook-query xmlns="DAV:" xmlns:card="urn:ietf:params:xml:ns:carddav">
        <prop>
          <getetag/>
          <card:address-data/>
        </prop>
      </card:addressbook-query>
    XML

    def each(&block)
      if block
        responses.each do |response|
          card = card_for(response)

          if card
            block.call(card)
          end
        end
      else
        to_enum(:each)
      end
    end

    def card_for(response)
      data = response.dig(:properties, ADDRESS_DATA)

      if data.nil? || data.empty?
        nil
      else
        Card.new(
          member_resource(response),
          value: ::Vcard::Vcard.decode(data).first,
          metadata: member_metadata(response)
        )
      end
    end

    def member_resource(response)
      @resource.with(path: response[:href], parameters: nil, merge: false)
    end

    def member_metadata(response)
      ::Protocol::HTTP::Headers[[["etag", response.dig(:properties, GETETAG).to_s]]]
    end
  end

  class AddressBooks < DAV::Multistatus
    include Enumerable

    DISPLAYNAME = :displayname

    RESOURCETYPE = :resourcetype

    ADDRESSBOOK = "addressbook"

    PROPERTIES = <<~XML
      <?xml version="1.0" encoding="utf-8"?>
      <propfind xmlns="DAV:">
        <prop>
          <displayname/>
          <resourcetype/>
        </prop>
      </propfind>
    XML

    def each(&block)
      if block
        responses.each do |response|
          unless Array(response.dig(:properties, RESOURCETYPE)).include?(ADDRESSBOOK)
            next
          end

          block.call({href: response[:href], display_name: response.dig(:properties, DISPLAYNAME)})
        end
      else
        to_enum(:each)
      end
    end
  end

  class AddressBook
    include Submit

    DEFAULT = "default"

    VCF = ".vcf"

    UID = "UID"

    def self.for(parent, user, name = DEFAULT)
      new(
        parent.with(path: "addressbooks/#{CardDAV.escape(user)}/#{CardDAV.escape(name)}/"),
        user,
        name
      )
    end

    def initialize(resource, user, name)
      @resource = resource
      @user = user
      @name = name
    end

    attr_reader :resource, :user, :name

    def cards = with_retry {Cards.report(@resource, Cards::QUERY)}

    def card(name) = Card.new(card_resource(name))

    def create(vcard, name: nil)
      name ||= vcard.value(UID)

      if name.nil? || name.to_s.empty?
        name = ::SecureRandom.uuid

        vcard = ::Vcard::Vcard::Maker.make2(vcard) do |maker|
          maker.add_field(::Vcard::DirectoryInfo::Field.create(UID, name))
        end
      end

      submit(Card, card_resource(name), vcard)
    end

    def card_resource(name)
      @resource.with(path: CardDAV.escape(name) + VCF, parameters: nil, merge: false)
    end
  end
end
