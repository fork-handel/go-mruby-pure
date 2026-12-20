# frozen_string_literal: true

# Vendored from ratalada's examples/wopi-client, which generates it from [MS-WOPI] section 3.3.5.1.2.
# Do not edit here: change it there and copy the file across.

require_relative "../client"

module Wopi
  module App
    # One editing session, as a WOPI client sees it.
    #
    # A server navigates a browser to an action URL carrying a WOPISrc and an
    # access token. Everything else the client needs — the file's name, size,
    # version, and what this user may do with it — comes from calling
    # CheckFileInfo back on the server. That call is the first thing any WOPI
    # client does, and its result decides what the editor may offer: section
    # 3.3.5.1.2's UserCanWrite, SupportsLocks, SupportsUpdate and the rest.
    class Session
      # @attribute action [String] which action was requested.
      # @attribute client [Wopi::Client] the client calling the server.
      # @attribute info [Wopi::Bodies::CheckFileInfoResponse] the file.
      attr_reader :action, :client, :info

      # @parameter action [String] one of section 6's action names.
      # @parameter wopi_src [String] the WOPISrc the server supplied.
      # @parameter access_token [String] the token the server supplied.
      # @parameter proof_key [OpenSSL::PKey::RSA, nil] the client's key.
      # @returns [Wopi::App::Session, nil] the session, or nil if the server
      #   would not tell us about the file.
      def self.open(action:, wopi_src:, access_token:, proof_key: nil)
        client = Client.new(wopi_src: wopi_src, access_token: access_token, proof_key: proof_key)
        answered = client.check_file_info

        return nil unless answered.success?

        new(action: action, client: client, info: answered.parsed)
      end

      # @parameter action [String] the action requested.
      # @parameter client [Wopi::Client] the client.
      # @parameter info [Wopi::Bodies::CheckFileInfoResponse] the file.
      def initialize(action:, client:, info:)
        @action = action
        @client = client
        @info = info
      end

      # Whether this session may change the file.
      #
      # Three things have to agree: the user has write permission, the server
      # supports being updated, and the server has not said editing cannot
      # save. An action that edits without all three will fail on PutFile, so
      # it is better refused up front.
      #
      # @returns [Boolean]
      def editable?
        info.user_can_write && info.supports_update && !info.editing_cannot_save
      end

      # Whether the action asked for writes to the file.
      #
      # @returns [Boolean]
      def writing?
        %w[edit editnew embededit formedit formsubmit].include?(action)
      end

      # Takes the lock an editing session needs.
      #
      # Section 3.3.5.1.14: the lock is a string the client chooses and the
      # server stores, and it lasts 30 minutes unless refreshed. A client that
      # edits without one can have its writes lost to another client's.
      #
      # @parameter lock [String] the lock identifier to take.
      # @returns [Wopi::Response] the server's answer.
      def lock(lock)
        client.lock(lock: lock)
      end

      # @returns [String] the file's contents.
      def contents
        client.get_file.body
      end

      # @returns [Hash] what the editor needs to render, for a view or a form.
      def to_h
        {
          action: action,
          file_name: info.base_file_name,
          extension: info.file_extension,
          size: info.size,
          version: info.version,
          owner: info.owner_id,
          user: info.user_friendly_name,
          editable: editable?,
          supports_locks: info.supports_locks,
          supports_update: info.supports_update,
          read_only: info.read_only
        }
      end
    end
  end
end
