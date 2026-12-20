# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.2.1.
# Do not edit here: change it there and copy the file across.

require "dry-schema"

module Wopi
  module Contracts
    # Validates a CheckFolderInfoResponse body as it arrives, before it reaches a struct.
    #
    # Keys are the spec's own PascalCase names rather than the structs' Ruby
    # ones, so a failure names the field the way the other implementation
    # does. Dry::Schema.JSON coerces the string keys off the wire onto them.
    CheckFolderInfoResponse = Dry::Schema.JSON do
      config.validate_keys = false

      optional(:"AADUserObjectId").value(:str?)
      optional(:"AccessTokenExpiry").value(:int?)
      optional(:"AllowEarlyFeatures").value(:bool?)
      optional(:"AllowExternalMarketplace").value(:bool?)
      optional(:"AppCatalogUrl").value(:str?)
      required(:"FolderName").value(:str?)
      optional(:"BreadcrumbBrandIconUrl").value(:str?)
      optional(:"BreadcrumbBrandName").value(:str?)
      optional(:"BreadcrumbBrandUrl").value(:str?)
      optional(:"BreadcrumbDocName").value(:str?)
      optional(:"BreadcrumbDocUrl").value(:str?)
      optional(:"BreadcrumbFolderName").value(:str?)
      optional(:"BreadcrumbFolderUrl").value(:str?)
      optional(:"ClientUrl").value(:str?)
      optional(:"CloseButtonClosesWindow").value(:bool?)
      optional(:"ClosePostMessage").value(:bool?)
      optional(:"CloseUrl").value(:str?)
      optional(:"DirectInvokeDAVUrl").value(:str?)
      optional(:"DisablePrint").value(:bool?)
      optional(:"EditNotificationPostMessage").value(:bool?)
      optional(:"FileSharingPostMessage").value(:bool?)
      optional(:"FileSharingUrl").value(:str?)
      optional(:"FileVersionPostMessage").value(:bool?)
      optional(:"FileVersionUrl").value(:str?)
      optional(:"HostAuthenticationId").value(:str?)
      optional(:"HostAuthenticationIdType").value(:str?)
      optional(:"HostEditUrl").value(:str?)
      optional(:"HostEmbeddedEditUrl").value(:str?)
      optional(:"HostEmbeddedViewUrl").value(:str?)
      optional(:"HostName").value(:str?)
      optional(:"HostNotes").value(:str?)
      optional(:"HostViewUrl").value(:str?)
      optional(:"IrmPolicyDescription").value(:str?)
      optional(:"IrmPolicyTitle").value(:str?)
      optional(:"IsAnonymousUser").value(:bool?)
      required(:"OpenInClientCommandUrl").value(:str?)
      required(:"OpenInClientPostMessage").value(:bool?)
      required(:"OwnerId").value(:str?)
      optional(:"PostMessageOrigin").value(:str?)
      optional(:"PresenceProvider").value(:str?)
      optional(:"PresenceUserId").value(:str?)
      optional(:"PrivacyUrl").value(:str?)
      optional(:"ProtectInClient").value(:bool?)
      optional(:"ReportAbusePostMessage").value(:bool?)
      optional(:"ReportAbuseUrl").value(:str?)
      optional(:"SafeLinksStatus").value(:str?)
      optional(:"SignoutUrl").value(:str?)
      optional(:"SupportsFileUserValue").value(:bool?)
      optional(:"SupportsSecureStore").value(:bool?)
      optional(:"TenantId").value(:str?)
      optional(:"TermsOfUseUrl").value(:str?)
      optional(:"UserCanReview").value(:bool?)
      optional(:"UserCanWrite").value(:bool?)
      optional(:"UserFriendlyName").value(:str?)
      optional(:"UserId").value(:str?)
      required(:"UserPrincipalName").value(:str?)
      optional(:"WebEditingDisabled").value(:bool?)
      optional(:"WorkflowPostMessage").value(:bool?)
      optional(:"WorkflowType").value(:array?)
      optional(:"WorkflowUrl").value(:str?)
    end
  end
end
