# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.1.5.1.
# Do not edit here: change it there and copy the file across.

require_relative "../discovery/document"
require_relative "catalogue"

module Wopi
  module App
    # Turns the catalogue into the document of section 3.1.5.1.
    #
    # One net-zone per scheme the client is reachable on, each advertising
    # every app, each advertising one action per extension. The urlsrc of each
    # action is this app's own action route plus the placeholders of section
    # 3.1.5.1.1.2.3.3, so a server can fill in what it knows and drop the
    # rest.
    module DiscoveryBuilder
      # The placeholders every action's urlsrc offers, as
      # `<name=PLACEHOLDER&>`. A server replaces the ones it understands.
      #
      # The names on the left are the query parameters Office for the web uses
      # for each; the values are section 3.1.5.1.1.2.3.3's placeholder names.
      PARAMETERS = { "ui" => "UI_LLCC", "rs" => "DC_LLCC", "dchat" => "DISABLE_CHAT", "embed" => "EMBEDDED", "na" => "DISABLE_ASYNC", "nb" => "DISABLE_BROADCAST", "fs" => "FULLSCREEN", "rec" => "RECORDING", "thm" => "THEME_ID", "bu" => "BUSINESS_USER" }.freeze

      # The net zones this client is reachable on, from section 6's
      # st_wopi-zone. A deployment on https only advertises the https ones.
      ZONES = ["internal-http", "internal-https", "external-http", "external-https"].freeze

      # @parameter origin [String] this client's own base URL, e.g.
      #   "https://wopi.example".
      # @parameter zones [Array] which of ZONES to advertise.
      # @parameter proof_key [OpenSSL::PKey::RSA, nil] the key to publish.
      # @returns [Wopi::Discovery::Root] the document.
      def self.build(origin:, zones: ["external-https"], proof_key: nil)
        Discovery::Root.new(
          { net_zone: zones.map { |zone| net_zone(zone, origin) } }
            .merge(proof_key.nil? ? {} : { proof_key: proof_key_element(proof_key) })
        )
      end

      # @parameter zone [String] one of ZONES.
      # @parameter origin [String] this client's base URL.
      # @returns [Wopi::Discovery::NetZone] the zone and everything under it.
      def self.net_zone(zone, origin)
        raise ArgumentError, "#{zone} is not one of #{ZONES.join(', ')}" unless ZONES.include?(zone)

        Discovery::NetZone.new(
          name: zone,
          app: CATALOGUE.map { |name, app| app_element(name, app, origin) }
        )
      end

      # @parameter name [String] the app's name, e.g. "Word".
      # @parameter app [Hash] its catalogue entry.
      # @parameter origin [String] this client's base URL.
      # @returns [Wopi::Discovery::AppName] the app and its actions.
      def self.app_element(name, app, origin)
        actions = app.fetch(:extensions).flat_map do |extension, offered|
          offered.map { |action| action_element(name, extension, action, origin) }
        end

        Discovery::AppName.new(
          name: name,
          fav_icon_url: "#{origin}#{app.fetch(:fav_icon_url)}",
          action: actions
        )
      end

      # @parameter app [String] the app's name.
      # @parameter extension [String] the file extension, without a dot.
      # @parameter action [Hash] the catalogue's entry for it.
      # @parameter origin [String] this client's base URL.
      # @returns [Wopi::Discovery::Action] the action element.
      def self.action_element(app, extension, action, origin)
        Discovery::Action.new(
          {
            name: action.fetch(:name),
            ext: extension,
            default: action.fetch(:default, false),
            urlsrc: urlsrc(app, action.fetch(:name), origin)
          }.merge(action[:requires].nil? ? {} : { requires: action.fetch(:requires) })
        )
      end

      # The urlsrc for one action: this app's route for it, then every
      # placeholder, each `&`-terminated so a server can drop any of them.
      #
      # @parameter app [String] the app's name.
      # @parameter action [String] the action's name.
      # @parameter origin [String] this client's base URL.
      # @returns [String] the urlsrc.
      def self.urlsrc(app, action, origin)
        offered = PARAMETERS.map { |name, placeholder| "<#{name}=#{placeholder}&>" }.join

        "#{origin}/#{action}/#{app.downcase}?#{offered}"
      end

      # @parameter key [OpenSSL::PKey::RSA] the client's proof key.
      # @returns [Wopi::Discovery::ProofKey] the element publishing it.
      def self.proof_key_element(key)
        parts = Proof.public_parts(key)

        # One key, so the old values repeat the current ones: the schema marks
        # all six attributes required, and a client that has never rotated has
        # nothing else to put there.
        Discovery::ProofKey.new(
          value: parts.fetch(:modulus),
          modulus: parts.fetch(:modulus),
          exponent: parts.fetch(:exponent),
          oldvalue: parts.fetch(:modulus),
          oldmodulus: parts.fetch(:modulus),
          oldexponent: parts.fetch(:exponent)
        )
      end
    end
  end
end
