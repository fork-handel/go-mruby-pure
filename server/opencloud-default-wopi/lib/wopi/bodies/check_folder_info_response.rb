# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.2.1.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of CheckFolderInfo.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class CheckFolderInfoResponse < Dry::Struct
      KEYS = { "AADUserObjectId" => "aad_user_object_id", "AccessTokenExpiry" => "access_token_expiry", "AllowEarlyFeatures" => "allow_early_features", "AllowExternalMarketplace" => "allow_external_marketplace", "AppCatalogUrl" => "app_catalog_url", "FolderName" => "folder_name", "BreadcrumbBrandIconUrl" => "breadcrumb_brand_icon_url", "BreadcrumbBrandName" => "breadcrumb_brand_name", "BreadcrumbBrandUrl" => "breadcrumb_brand_url", "BreadcrumbDocName" => "breadcrumb_doc_name", "BreadcrumbDocUrl" => "breadcrumb_doc_url", "BreadcrumbFolderName" => "breadcrumb_folder_name", "BreadcrumbFolderUrl" => "breadcrumb_folder_url", "ClientUrl" => "client_url", "CloseButtonClosesWindow" => "close_button_closes_window", "ClosePostMessage" => "close_post_message", "CloseUrl" => "close_url", "DirectInvokeDAVUrl" => "direct_invoke_dav_url", "DisablePrint" => "disable_print", "EditNotificationPostMessage" => "edit_notification_post_message", "FileSharingPostMessage" => "file_sharing_post_message", "FileSharingUrl" => "file_sharing_url", "FileVersionPostMessage" => "file_version_post_message", "FileVersionUrl" => "file_version_url", "HostAuthenticationId" => "host_authentication_id", "HostAuthenticationIdType" => "host_authentication_id_type", "HostEditUrl" => "host_edit_url", "HostEmbeddedEditUrl" => "host_embedded_edit_url", "HostEmbeddedViewUrl" => "host_embedded_view_url", "HostName" => "host_name", "HostNotes" => "host_notes", "HostViewUrl" => "host_view_url", "IrmPolicyDescription" => "irm_policy_description", "IrmPolicyTitle" => "irm_policy_title", "IsAnonymousUser" => "is_anonymous_user", "OpenInClientCommandUrl" => "open_in_client_command_url", "OpenInClientPostMessage" => "open_in_client_post_message", "OwnerId" => "owner_id", "PostMessageOrigin" => "post_message_origin", "PresenceProvider" => "presence_provider", "PresenceUserId" => "presence_user_id", "PrivacyUrl" => "privacy_url", "ProtectInClient" => "protect_in_client", "ReportAbusePostMessage" => "report_abuse_post_message", "ReportAbuseUrl" => "report_abuse_url", "SafeLinksStatus" => "safe_links_status", "SignoutUrl" => "signout_url", "SupportsFileUserValue" => "supports_file_user_value", "SupportsSecureStore" => "supports_secure_store", "TenantId" => "tenant_id", "TermsOfUseUrl" => "terms_of_use_url", "UserCanReview" => "user_can_review", "UserCanWrite" => "user_can_write", "UserFriendlyName" => "user_friendly_name", "UserId" => "user_id", "UserPrincipalName" => "user_principal_name", "WebEditingDisabled" => "web_editing_disabled", "WorkflowPostMessage" => "workflow_post_message", "WorkflowType" => "workflow_type", "WorkflowUrl" => "workflow_url" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute? :aad_user_object_id, Types::String.default("")
      attribute? :access_token_expiry, Types::Integer.default(0)
      attribute? :allow_early_features, Types::Bool.default(false)
      attribute? :allow_external_marketplace, Types::Bool.default(false)
      attribute? :app_catalog_url, Types::String.default("")
      attribute :folder_name, Types::String
      attribute? :breadcrumb_brand_icon_url, Types::String.default("")
      attribute? :breadcrumb_brand_name, Types::String.default("")
      attribute? :breadcrumb_brand_url, Types::String.default("")
      attribute? :breadcrumb_doc_name, Types::String.default("")
      attribute? :breadcrumb_doc_url, Types::String.default("")
      attribute? :breadcrumb_folder_name, Types::String.default("")
      attribute? :breadcrumb_folder_url, Types::String.default("")
      attribute? :client_url, Types::String.default("")
      attribute? :close_button_closes_window, Types::Bool.default(false)
      attribute? :close_post_message, Types::Bool.default(false)
      attribute? :close_url, Types::String.default("")
      attribute? :direct_invoke_dav_url, Types::String.default("")
      attribute? :disable_print, Types::Bool.default(false)
      attribute? :edit_notification_post_message, Types::Bool.default(false)
      attribute? :file_sharing_post_message, Types::Bool.default(false)
      attribute? :file_sharing_url, Types::String.default("")
      attribute? :file_version_post_message, Types::Bool.default(false)
      attribute? :file_version_url, Types::String.default("")
      attribute? :host_authentication_id, Types::String.default("")
      attribute? :host_authentication_id_type, Types::String.default("")
      attribute? :host_edit_url, Types::String.default("")
      attribute? :host_embedded_edit_url, Types::String.default("")
      attribute? :host_embedded_view_url, Types::String.default("")
      attribute? :host_name, Types::String.default("")
      attribute? :host_notes, Types::String.default("")
      attribute? :host_view_url, Types::String.default("")
      attribute? :irm_policy_description, Types::String.default("")
      attribute? :irm_policy_title, Types::String.default("")
      attribute? :is_anonymous_user, Types::Bool.default(false)
      attribute :open_in_client_command_url, Types::String
      attribute :open_in_client_post_message, Types::Bool
      attribute :owner_id, Types::String
      attribute? :post_message_origin, Types::String.default("")
      attribute? :presence_provider, Types::String.default("")
      attribute? :presence_user_id, Types::String.default("")
      attribute? :privacy_url, Types::String.default("")
      attribute? :protect_in_client, Types::Bool.default(false)
      attribute? :report_abuse_post_message, Types::Bool.default(false)
      attribute? :report_abuse_url, Types::String.default("")
      attribute? :safe_links_status, Types::String.default("")
      attribute? :signout_url, Types::String.default("")
      attribute? :supports_file_user_value, Types::Bool.default(false)
      attribute? :supports_secure_store, Types::Bool.default(false)
      attribute? :tenant_id, Types::String.default("")
      attribute? :terms_of_use_url, Types::String.default("")
      attribute? :user_can_review, Types::Bool.default(false)
      attribute? :user_can_write, Types::Bool.default(false)
      attribute? :user_friendly_name, Types::String.default("")
      attribute? :user_id, Types::String.default("")
      attribute :user_principal_name, Types::String
      attribute? :web_editing_disabled, Types::Bool.default(false)
      attribute? :workflow_post_message, Types::Bool.default(false)
      attribute? :workflow_type, Types::Array.of(Types::String).default([].freeze)
      attribute? :workflow_url, Types::String.default("")

      # @returns [Hash] the body as the protocol spells it.
      def to_wire
        to_h.each_with_object({}) { |(key, value), carry| carry[WIRE.fetch(key.to_s, key.to_s)] = value }
      end
    end
  end
end
