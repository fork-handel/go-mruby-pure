# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.2.
# Do not edit here: change it there and copy the file across.

require_relative "../types"
require_relative "../definitions"

module Wopi
  module Bodies
    # The response body of CheckFileInfo.
    #
    # The spec names fields in PascalCase; KEYS maps those onto the Ruby
    # attribute names, so a body off the wire is accepted as it arrives and
    # `to_wire` puts the spec's spelling back.
    class CheckFileInfoResponse < Dry::Struct
      KEYS = { "AADUserObjectId" => "aad_user_object_id", "AccessTokenExpiry" => "access_token_expiry", "AllowAddActivitiesUserBatching" => "allow_add_activities_user_batching", "AllowAdditionalMicrosoftServices" => "allow_additional_microsoft_services", "AllowEarlyFeatures" => "allow_early_features", "AllowErrorReportPrompt" => "allow_error_report_prompt", "AllowExternalMarketplace" => "allow_external_marketplace", "AppCatalogUrl" => "app_catalog_url", "AppliedPolicyId" => "applied_policy_id", "BaseFileName" => "base_file_name", "BreadcrumbBrandName" => "breadcrumb_brand_name", "BreadcrumbBrandUrl" => "breadcrumb_brand_url", "BreadcrumbDocName" => "breadcrumb_doc_name", "BreadcrumbDocUrl" => "breadcrumb_doc_url", "BreadcrumbFolderName" => "breadcrumb_folder_name", "BreadcrumbFolderUrl" => "breadcrumb_folder_url", "ClientUrl" => "client_url", "CloseButtonClosesWindow" => "close_button_closes_window", "ClosePostMessage" => "close_post_message", "CloseUrl" => "close_url", "DirectInvokeDAVUrl" => "direct_invoke_dav_url", "DisableBrowserCachingOfUserContent" => "disable_browser_caching_of_user_content", "DisablePrint" => "disable_print", "DisableTranslation" => "disable_translation", "DownloadUrl" => "download_url", "EditAndReplyUrl" => "edit_and_reply_url", "EditingCannotSave" => "editing_cannot_save", "EditModePostMessage" => "edit_mode_post_message", "EditNotificationPostMessage" => "edit_notification_post_message", "EmbeddingPageOrigin" => "embedding_page_origin", "EmbeddingPageSessionInfo" => "embedding_page_session_info", "EnabledApplicationFeatures" => "enabled_application_features", "FileEmbedCommandPostMessage" => "file_embed_command_post_message", "FileEmbedCommandUrl" => "file_embed_command_url", "FileExtension" => "file_extension", "FileNameMaxLength" => "file_name_max_length", "FileSharingPostMessage" => "file_sharing_post_message", "FileSharingUrl" => "file_sharing_url", "FileUrl" => "file_url", "FileVersionPostMessage" => "file_version_post_message", "FileVersionUrl" => "file_version_url", "HostAuthenticationId" => "host_authentication_id", "HostAuthenticationIdType" => "host_authentication_id_type", "HostDivSyndicationViewUrl" => "host_div_syndication_view_url", "HostEditUrl" => "host_edit_url", "HostEmbeddedEditUrl" => "host_embedded_edit_url", "HostEmbeddedViewUrl" => "host_embedded_view_url", "HostName" => "host_name", "HostNotes" => "host_notes", "HostRestUrl" => "host_rest_url", "HostViewUrl" => "host_view_url", "InsertImagePostMessage" => "insert_image_post_message", "IrmPolicyDescription" => "irm_policy_description", "IrmPolicyTitle" => "irm_policy_title", "IsAnonymousUser" => "is_anonymous_user", "IsEduUser" => "is_edu_user", "IsYammerEnabled" => "is_yammer_enabled", "LastModifiedTime" => "last_modified_time", "LicenseCheckForEditIsEnabled" => "license_check_for_edit_is_enabled", "LicensedOrganization" => "licensed_organization", "OfficeCollaborationServiceEndpointUrl" => "office_collaboration_service_endpoint_url", "OpenInClientCommandUrl" => "open_in_client_command_url", "OpenInClientPostMessage" => "open_in_client_post_message", "OwnerId" => "owner_id", "PermissionsPostMessage" => "permissions_post_message", "PolicyCheckPostMessage" => "policy_check_post_message", "PostMessageOrigin" => "post_message_origin", "PresenceProvider" => "presence_provider", "PresenceUserId" => "presence_user_id", "PrivacyUrl" => "privacy_url", "ProtectedFile" => "protected_file", "ProtectInClient" => "protect_in_client", "ReadOnly" => "read_only", "ReportAbusePostMessage" => "report_abuse_post_message", "ReportAbuseUrl" => "report_abuse_url", "RestrictedWebViewOnly" => "restricted_web_view_only", "SafeLinksStatus" => "safe_links_status", "SHA256" => "sha256", "SignInUrl" => "sign_in_url", "SignoutUrl" => "signout_url", "Size" => "size", "SupportedShareUrlTypes" => "supported_share_url_types", "SupportsAddActivities" => "supports_add_activities", "SupportsCheckPolicy" => "supports_check_policy", "SupportsCheckUserAccess" => "supports_check_user_access", "SupportsCoauth" => "supports_coauth", "SupportsCobalt" => "supports_cobalt", "SupportsContactsResolution" => "supports_contacts_resolution", "SupportsContainers" => "supports_containers", "SupportsDeleteFile" => "supports_delete_file", "SupportsEcosystem" => "supports_ecosystem", "SupportsExtendedLockLength" => "supports_extended_lock_length", "SupportsFileCreation" => "supports_file_creation", "SupportsFileUserValue" => "supports_file_user_value", "SupportsFolders" => "supports_folders", "SupportsGetActivities" => "supports_get_activities", "SupportsGetLock" => "supports_get_lock", "SupportsGrantUserAccess" => "supports_grant_user_access", "SupportsLocks" => "supports_locks", "SupportsPolicies" => "supports_policies", "SupportsRename" => "supports_rename", "SupportsReviewing" => "supports_reviewing", "SupportsScenarioLinks" => "supports_scenario_links", "SupportsSecureStore" => "supports_secure_store", "SupportsUpdate" => "supports_update", "SupportsUserInfo" => "supports_user_info", "TenantId" => "tenant_id", "TermsOfUseUrl" => "terms_of_use_url", "TimeZone" => "time_zone", "UniqueContentId" => "unique_content_id", "UserCanAttend" => "user_can_attend", "UserCanNotWriteRelative" => "user_can_not_write_relative", "UserCanPresent" => "user_can_present", "UserCanRename" => "user_can_rename", "UserCanReview" => "user_can_review", "UserCanWrite" => "user_can_write", "UserFriendlyName" => "user_friendly_name", "UserId" => "user_id", "UserInfo" => "user_info", "UserPrincipalName" => "user_principal_name", "Version" => "version", "WebEditingDisabled" => "web_editing_disabled", "WorkflowPostMessage" => "workflow_post_message", "WorkflowType" => "workflow_type", "WorkflowUrl" => "workflow_url" }.freeze
      WIRE = KEYS.invert.freeze

      transform_keys { |key| KEYS.fetch(key.to_s, key).to_sym }

      attribute? :aad_user_object_id, Types::String.default("")
      attribute? :access_token_expiry, Types::Integer.default(0)
      attribute? :allow_add_activities_user_batching, Types::Bool.default(false)
      attribute? :allow_additional_microsoft_services, Types::Bool.default(false)
      attribute? :allow_early_features, Types::Bool.default(false)
      attribute? :allow_error_report_prompt, Types::Bool.default(false)
      attribute? :allow_external_marketplace, Types::Bool.default(false)
      attribute? :app_catalog_url, Types::String.default("")
      attribute? :applied_policy_id, Types::String.default("")
      attribute :base_file_name, Types::String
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
      attribute? :disable_browser_caching_of_user_content, Types::Bool.default(false)
      attribute? :disable_print, Types::Bool.default(false)
      attribute? :disable_translation, Types::Bool.default(false)
      attribute? :download_url, Types::String.default("")
      attribute? :edit_and_reply_url, Types::String.default("")
      attribute? :editing_cannot_save, Types::Bool.default(false)
      attribute? :edit_mode_post_message, Types::Bool.default(false)
      attribute? :edit_notification_post_message, Types::Bool.default(false)
      attribute? :embedding_page_origin, Types::String.default("")
      attribute? :embedding_page_session_info, Types::String.default("")
      attribute? :enabled_application_features, Types::Array.of(Types::String).default([].freeze)
      attribute? :file_embed_command_post_message, Types::Bool.default(false)
      attribute? :file_embed_command_url, Types::String.default("")
      attribute? :file_extension, Types::String.default("")
      attribute? :file_name_max_length, Types::Integer.default(250)
      attribute? :file_sharing_post_message, Types::Bool.default(false)
      attribute? :file_sharing_url, Types::String.default("")
      attribute? :file_url, Types::String.default("")
      attribute? :file_version_post_message, Types::Bool.default(false)
      attribute? :file_version_url, Types::String.default("")
      attribute? :host_authentication_id, Types::String.default("")
      attribute? :host_authentication_id_type, Types::String.default("")
      attribute? :host_div_syndication_view_url, Types::String.default("")
      attribute? :host_edit_url, Types::String.default("")
      attribute? :host_embedded_edit_url, Types::String.default("")
      attribute? :host_embedded_view_url, Types::String.default("")
      attribute? :host_name, Types::String.default("")
      attribute? :host_notes, Types::String.default("")
      attribute? :host_rest_url, Types::String.default("")
      attribute? :host_view_url, Types::String.default("")
      attribute? :insert_image_post_message, Types::Bool.default(false)
      attribute? :irm_policy_description, Types::String.default("")
      attribute? :irm_policy_title, Types::String.default("")
      attribute? :is_anonymous_user, Types::Bool.default(false)
      attribute? :is_edu_user, Types::Bool.default(false)
      attribute? :is_yammer_enabled, Types::Bool.default(false)
      attribute? :last_modified_time, Types::String.default("")
      attribute? :license_check_for_edit_is_enabled, Types::Bool.default(false)
      attribute? :licensed_organization, Types::String.default("")
      attribute :office_collaboration_service_endpoint_url, Types::String
      attribute :open_in_client_command_url, Types::String
      attribute :open_in_client_post_message, Types::Bool
      attribute :owner_id, Types::String
      attribute? :permissions_post_message, Types::Bool.default(false)
      attribute? :policy_check_post_message, Types::Bool.default(false)
      attribute? :post_message_origin, Types::String.default("")
      attribute? :presence_provider, Types::String.default("")
      attribute? :presence_user_id, Types::String.default("")
      attribute? :privacy_url, Types::String.default("")
      attribute? :protected_file, Types::Bool.default(false)
      attribute? :protect_in_client, Types::Bool.default(false)
      attribute? :read_only, Types::Bool.default(false)
      attribute? :report_abuse_post_message, Types::Bool.default(false)
      attribute? :report_abuse_url, Types::String.default("")
      attribute? :restricted_web_view_only, Types::Bool.default(false)
      attribute? :safe_links_status, Types::String.default("")
      attribute? :sha256, Types::String.default("")
      attribute? :sign_in_url, Types::String.default("")
      attribute? :signout_url, Types::String.default("")
      attribute :size, Types::Integer
      attribute? :supported_share_url_types, Types::Array.of(Types::String).default([].freeze)
      attribute? :supports_add_activities, Types::Bool.default(false)
      attribute? :supports_check_policy, Types::Bool.default(false)
      attribute? :supports_check_user_access, Types::Bool.default(false)
      attribute? :supports_coauth, Types::Bool.default(false)
      attribute? :supports_cobalt, Types::Bool.default(false)
      attribute? :supports_contacts_resolution, Types::Bool.default(false)
      attribute? :supports_containers, Types::Bool.default(false)
      attribute? :supports_delete_file, Types::Bool.default(false)
      attribute? :supports_ecosystem, Types::Bool.default(false)
      attribute? :supports_extended_lock_length, Types::Bool.default(false)
      attribute? :supports_file_creation, Types::Bool.default(false)
      attribute? :supports_file_user_value, Types::Bool.default(false)
      attribute? :supports_folders, Types::Bool.default(false)
      attribute? :supports_get_activities, Types::Bool.default(false)
      attribute? :supports_get_lock, Types::Bool.default(false)
      attribute? :supports_grant_user_access, Types::Bool.default(false)
      attribute? :supports_locks, Types::Bool.default(false)
      attribute? :supports_policies, Types::Bool.default(false)
      attribute? :supports_rename, Types::Bool.default(false)
      attribute? :supports_reviewing, Types::Bool.default(false)
      attribute? :supports_scenario_links, Types::Bool.default(false)
      attribute? :supports_secure_store, Types::Bool.default(false)
      attribute? :supports_update, Types::Bool.default(false)
      attribute? :supports_user_info, Types::Bool.default(false)
      attribute? :tenant_id, Types::String.default("")
      attribute? :terms_of_use_url, Types::String.default("")
      attribute? :time_zone, Types::String.default("")
      attribute? :unique_content_id, Types::String.default("")
      attribute? :user_can_attend, Types::Bool.default(false)
      attribute? :user_can_not_write_relative, Types::Bool.default(false)
      attribute? :user_can_present, Types::Bool.default(false)
      attribute? :user_can_rename, Types::Bool.default(false)
      attribute? :user_can_review, Types::Bool.default(false)
      attribute? :user_can_write, Types::Bool.default(false)
      attribute? :user_friendly_name, Types::String.default("")
      attribute? :user_id, Types::String.default("")
      attribute? :user_info, Types::String.default("")
      attribute :user_principal_name, Types::String
      attribute :version, Types::String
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
