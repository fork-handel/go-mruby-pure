#!/usr/bin/env ruby
#
# certificate_warning_dialog.rb
# Copyright (C) 2026 nathan <nathan@elitedesk>
#
# Distributed under terms of the MIT license.
#

module PlaatFm
  module Ui
    # Asks whether the certificate a server presented should be trusted.
    #
    # This is the dialog Geary shows when a server's certificate cannot be verified (CertificateWarningDialog), with the same answers.
    class CertificateWarningDialog
      REJECT = "reject"
      TRUST = "trust"
      ALWAYS_TRUST = "always-trust"

      def self.present(host:, certificate:, errors: nil, parent: nil, &block)
        new(
          host: host,
          certificate: certificate,
          errors: errors,
          parent: parent,
          &block
        ).present
      end

      def initialize(host:, certificate:, errors: nil, parent: nil, &block)
        @host = host.to_s
        @certificate = certificate
        @errors = errors
        @parent = parent
        @block = block
      end

      def present
        dialog.tap do |alert|
          alert.signal_connect("response") do |_alert, response|
            @block&.call(response)
          end
          alert.present(@parent)
        end
      end

      def dialog
        @dialog ||= Adwaita::AlertDialog.new(heading, body).tap do |alert|
          alert.add_response(REJECT,       _("Reject"))
          alert.add_response(TRUST,        _("Trust Once"))
          alert.add_response(ALWAYS_TRUST, _("Always Trust"))

          alert.set_response_appearance(TRUST,        Adwaita::ResponseAppearance::SUGGESTED)
          alert.set_response_appearance(ALWAYS_TRUST, Adwaita::ResponseAppearance::SUGGESTED)

          alert.set_default_response(TRUST)
          alert.set_close_response(REJECT)
        end
      end

      def heading
        _("The certificate of %{host} is not trusted").to_s % { host: @host }
      end

      def body
        [
          _("Only continue if you know and trust this server."),
          "",
          subject_line,
          issuer_line,
          validity_line,
          errors_line
        ].compact.join("\n")
      end

      def subject_line
        _("Subject: %{subject}").to_s % { subject: @certificate.subject_name }
      rescue StandardError
        nil
      end

      def issuer_line
        _("Issuer: %{issuer}").to_s % { issuer: @certificate.issuer_name }
      rescue StandardError
        nil
      end

      def validity_line
        date = certificate_date
        if date.nil? || date.empty?
          nil
        else
          _("Valid until: %{date}").to_s % { date: date }
        end
      rescue StandardError
        nil
      end

      def errors_line
        if @errors.nil?
          nil
        else
          problems = format_certificate_errors(@errors)
          if problems.nil? || problems.empty?
            nil
          else
            _("Problems: %{errors}").to_s % { errors: problems }
          end
        end
      rescue StandardError
        nil
      end

      private

        def certificate_date
          if @certificate.respond_to?(:not_valid_after)
            value = @certificate.not_valid_after
          elsif @certificate.respond_to?(:expiration_date)
            value = @certificate.expiration_date
          else
            value = nil
          end

          if value.nil?
            nil
          else
            formatted = nil
            if value.respond_to?(:format)
              formatted_value = value.format("%Y-%m-%d %H:%M:%S %Z").to_s
              unless formatted_value.empty?
                formatted = formatted_value
              end
            end

            if formatted
              formatted
            else
              value.to_s
            end
          end
        rescue StandardError
          nil
        end

        def format_certificate_errors(errors)
          names = certificate_error_names(errors)
          if names.empty?
            errors.to_s
          else
            names.map { |name| certificate_error_message(name) }.join(", ")
          end
        end

        def certificate_error_names(errors)
          if Gio::TlsCertificateFlags.respond_to?(:values)
            values = Gio::TlsCertificateFlags.values
          else
            values = []
          end

          if values.empty?
            []
          else
            values.select do |flag|
              if flag.respond_to?(:nick)
                nick = flag.nick.to_s
              else
                nick = nil
              end
              if nick.nil? || nick.empty? || nick == "no-flags" || nick == "validate-all"
                next false
              end

              certificate_error_set?(errors, flag, nick)
            end.map { |flag| flag.nick.to_s }
          end
        rescue StandardError
          []
        end

        def certificate_error_set?(errors, flag, nick)
          matched = false

          if errors.respond_to?(:include?) && errors.include?(flag)
            matched = true
          end

          if !matched && errors.respond_to?(:[])
            begin
              if errors[nick]
                matched = true
              end
            rescue StandardError
              nil
            end
          end

          predicate = "#{nick.tr('-', '_')}?"
          if !matched && errors.respond_to?(predicate)
            matched = errors.public_send(predicate)
          end

          if !matched
            if flag.respond_to?(:to_i)
              value = flag.to_i
            else
              value = nil
            end
            if value && value != 0
              if errors.respond_to?(:to_i)
                int_errors = errors.to_i
              else
                int_errors = nil
              end
              if int_errors
                matched = (int_errors & value) == value
              end
            end
          end

          !!matched
        rescue StandardError
          false
        end

        def certificate_error_message(name)
          case name.to_s
          when "unknown-ca"
            _("the server’s certificate is not signed by a known authority")
          when "bad-identity"
            _("the server’s identity does not match the certificate")
          when "not-activated"
            _("the server’s certificate is not active yet")
          when "expired"
            _("the server’s certificate has expired")
          when "revoked"
            _("the server’s certificate has been revoked")
          when "insecure"
            _("the server’s certificate is considered insecure")
          when "generic-error"
            _("an error occurred while processing the server’s certificate")
          else
            name.to_s.tr("-", " ")
          end
        end
    end
  end
end
