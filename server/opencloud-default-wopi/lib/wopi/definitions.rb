# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 7.1.
# Do not edit here: change it there and copy the file across.

require_relative "types"

module Wopi
  # The shared `person` type, referenced as "#/definitions/person".
  class Person < Dry::Struct
    KEYS = { "Id" => "id", "Provider" => "provider", "Name" => "name", "PictureUrl" => "picture_url", "Email" => "email", "Roles" => "roles", "HostId" => "host_id", "HostProvider" => "host_provider", "HostName" => "host_name", "HostPictureUrl" => "host_picture_url", "HostEmail" => "host_email", "HostRoles" => "host_roles" }.freeze

    transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

    attribute? :id, Types::String.default("")
    attribute? :provider, Types::String.default("")
    attribute? :name, Types::String.default("")
    attribute? :picture_url, Types::String.default("")
    attribute? :email, Types::String.default("")
    attribute? :roles, Types::Array.of(Types::String).default([].freeze)
    attribute? :host_id, Types::String.optional.default(nil)
    attribute? :host_provider, Types::String.optional.default(nil)
    attribute? :host_name, Types::String.optional.default(nil)
    attribute? :host_picture_url, Types::String.optional.default(nil)
    attribute? :host_email, Types::String.optional.default(nil)
    attribute? :host_roles, Types::Array.of(Types::String).optional.default(nil)
  end

  # The shared `activity` type, referenced as "#/definitions/activity".
  class Activity < Dry::Struct
    KEYS = { "Type" => "type", "Id" => "id", "Timestamp" => "timestamp", "HostTimestamp" => "host_timestamp", "People" => "people", "Data" => "data" }.freeze

    transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

    # Data, stated inline by the spec rather than as a shared definition.
    class Data < Dry::Struct
      KEYS = { "CommentText" => "comment_text", "ContentAction" => "content_action", "ContentId" => "content_id", "NavigationId" => "navigation_id", "ContentOrigin" => "content_origin", "ParentContentId" => "parent_content_id", "Revisions" => "revisions" }.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute? :comment_text, Types::String.default("")
      attribute? :content_action, Types::String.default("")
      attribute? :content_id, Types::String.default("")
      attribute? :navigation_id, Types::String.default("")
      attribute? :content_origin, Types::String.default("")
      attribute? :parent_content_id, Types::String.default("")
      attribute? :revisions, Types::Array.of(Types::String).default([].freeze)
    end

    attribute? :type, Types::String.default("")
    attribute? :id, Types::String.default("")
    attribute? :timestamp, Types::String.default("")
    attribute? :host_timestamp, Types::String.default("")
    attribute? :people, Types::Array.of(Person).default([].freeze)
    attribute? :data, Data.optional.default(nil)
  end
end
