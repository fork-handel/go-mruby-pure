# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 6.
# Do not edit here: change it there and copy the file across.

require_relative "types"

module Wopi
  # The discovery document a WOPI client serves at GET /hosting/discovery.
  #
  # Section 6's XML schema, as structs: a document is one or more net-zones,
  # each holding apps, each holding actions, plus an optional proof-key. The
  # enumerations are real constraints, so an action name or zone the schema
  # does not define fails where the document is built rather than when a
  # server rejects it.
  module Discovery
    # st_wopi-action-values, from the schema in section 6.
    module ActionValues
      VALUES = ["view", "edit", "mobileView", "embedview", "embededit", "present", "presentservice", "attend", "attendservice", "editnew", "imagepreview", "interactivepreview", "formsubmit", "formedit", "rest", "preloadview", "preloadedit", "rtc", "getinfo", "convert", "syndicate", "legacywebservice", "collab", "formpreview", "documentchat"].freeze
    end

    # st_wopi-zone, from the schema in section 6.
    module Zone
      VALUES = ["internal-http", "internal-https", "external-http", "external-https"].freeze
    end

    # ct_wopi-action, from the schema in section 6.
    class Action < Dry::Struct
      # Ruby attribute => the XSD's spelling of it.
      ATTRIBUTES = { "name" => "name", "default" => "default", "requires" => "requires", "urlsrc" => "urlsrc", "ext" => "ext", "progid" => "progid", "newprogid" => "newprogid", "newext" => "newext", "use_parent" => "useParent", "targetext" => "targetext" }.freeze

      # Child elements, in the order the schema's xs:sequence requires.
      ELEMENTS = [].freeze

      attribute :name, Types::String.enum(*ActionValues::VALUES)
      attribute? :default, Types::Params::Bool.default(false)
      attribute? :requires, Types::String.optional.default(nil)
      attribute :urlsrc, Types::String
      attribute? :ext, Types::String.optional.default(nil)
      attribute? :progid, Types::String.optional.default(nil)
      attribute? :newprogid, Types::String.optional.default(nil)
      attribute? :newext, Types::String.optional.default(nil)
      attribute? :use_parent, Types::Params::Bool.default(false)
      attribute? :targetext, Types::String.optional.default(nil)

      # @returns [String] the XSD element name for this type.
      def self.element_name
        "wopi-action"
      end
    end

    # ct_proof-key, from the schema in section 6.
    class ProofKey < Dry::Struct
      # Ruby attribute => the XSD's spelling of it.
      ATTRIBUTES = { "exponent" => "exponent", "modulus" => "modulus", "oldexponent" => "oldexponent", "oldmodulus" => "oldmodulus", "oldvalue" => "oldvalue", "value" => "value" }.freeze

      # Child elements, in the order the schema's xs:sequence requires.
      ELEMENTS = [].freeze

      attribute :exponent, Types::String
      attribute :modulus, Types::String
      attribute :oldexponent, Types::String
      attribute :oldmodulus, Types::String
      attribute :oldvalue, Types::String
      attribute :value, Types::String

      # @returns [String] the XSD element name for this type.
      def self.element_name
        "proof-key"
      end
    end

    # ct_app-name, from the schema in section 6.
    class AppName < Dry::Struct
      # Ruby attribute => the XSD's spelling of it.
      ATTRIBUTES = { "name" => "name", "fav_icon_url" => "favIconUrl", "check_license" => "checkLicense" }.freeze

      # Child elements, in the order the schema's xs:sequence requires.
      ELEMENTS = [["action", "action"]].freeze

      attribute :name, Types::String
      attribute? :fav_icon_url, Types::String.optional.default(nil)
      attribute? :check_license, Types::Params::Bool.default(false)

      attribute :action, Types::Array.of(Action)

      # @returns [String] the XSD element name for this type.
      def self.element_name
        "app-name"
      end
    end

    # ct_net-zone, from the schema in section 6.
    class NetZone < Dry::Struct
      # Ruby attribute => the XSD's spelling of it.
      ATTRIBUTES = { "name" => "name" }.freeze

      # Child elements, in the order the schema's xs:sequence requires.
      ELEMENTS = [["app", "app"]].freeze

      attribute? :name, Types::String.enum(*Zone::VALUES).optional.default(nil)

      attribute :app, Types::Array.of(AppName)

      # @returns [String] the XSD element name for this type.
      def self.element_name
        "net-zone"
      end
    end

    # ct_wopi-discovery, from the schema in section 6.
    class Root < Dry::Struct
      # Ruby attribute => the XSD's spelling of it.
      ATTRIBUTES = {  }.freeze

      # Child elements, in the order the schema's xs:sequence requires.
      ELEMENTS = [["net_zone", "net-zone"], ["proof_key", "proof-key"]].freeze

      attribute :net_zone, Types::Array.of(NetZone)
      attribute? :proof_key, ProofKey.optional.default(nil)

      # @returns [String] the XSD element name for this type.
      def self.element_name
        "wopi-discovery"
      end
    end
  end
end
