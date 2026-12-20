# frozen_string_literal: true

require "tempfile"
require "tmpdir"
require "openssl"

require "glib2"
require "gio2"

require_relative "../../lib/plaat_fm/shared/certificate_manager"

describe PlaatFm::Shared::CertificateManager do
  def build_certificate(serial:, dns_name: "localhost")
    key = OpenSSL::PKey::RSA.new(2048)
    name = OpenSSL::X509::Name.parse("/CN=#{dns_name}")

    cert = OpenSSL::X509::Certificate.new.tap do |cert|
      cert.version = 2
      cert.serial = OpenSSL::BN.new(serial.to_s)
      cert.subject = name
      cert.issuer = name
      cert.public_key = key.public_key
      cert.not_before = Time.now - 3600
      cert.not_after = Time.now + 3600 * 24
    end

    extension_factory = OpenSSL::X509::ExtensionFactory.new.tap do |extension_factory|
      extension_factory.subject_certificate = cert
      extension_factory.issuer_certificate = cert
    end
    cert.add_extension(extension_factory.create_extension("basicConstraints", "CA:FALSE", true))
    cert.add_extension(extension_factory.create_extension("subjectKeyIdentifier", "hash", false))
    cert.add_extension(extension_factory.create_extension("subjectAltName", "DNS:#{dns_name}", false))
    cert.sign(key, OpenSSL::Digest.new("SHA256"))

    cert
  end

  def tls_certificate(x509_certificate)
    pem = x509_certificate.to_pem
    file = Tempfile.new(["cert", ".pem"]).tap do |file|
      file.binmode
      file.write(pem)
      file.flush
    end
    Gio::TlsCertificate.new(file.path)
  ensure
    if file
      file.close
      file.unlink
    end
  end

  URI_ONE = "https://certificate-manager-test.invalid"
  URI_TWO = "https://other-certificate-manager-test.invalid"

  let(:manager) { PlaatFm::Shared::CertificateManager.new }
  let(:certificate) { tls_certificate(build_certificate(serial: 1, dns_name: "certificate-manager-test.invalid")) }

  it "does not trust a certificate it has never seen" do
    expect(manager.trusted?(certificate, URI_ONE)).to be == false
  end

  it "trusts a certificate for the session once it is told to" do
    manager.trust(certificate, URI_ONE)

    expect(manager.trusted?(certificate, URI_ONE)).to be == true
  end

  it "trusts only the host it was told about" do
    manager.trust(certificate, URI_ONE)

    expect(manager.trusted?(certificate, URI_TWO)).to be == false
  end

  it "stops trusting a host once it is forgotten" do
    manager.trust(certificate, URI_ONE)
    manager.forget(URI_ONE)

    expect(manager.trusted?(certificate, URI_ONE)).to be == false
  end

  it "says which host was trusted" do
    hosts = []
    manager.signal_connect("trusted") { |_manager, host| hosts << host }

    manager.trust(certificate, URI_ONE)

    expect(hosts).to be == ["certificate-manager-test.invalid"]
  end

  it "says which host was refused" do
    hosts = []
    manager.signal_connect("rejected") { |_manager, host| hosts << host }

    manager.reject(URI_ONE)

    expect(hosts).to be == ["certificate-manager-test.invalid"]
  end

  it "puts a session trust in the bundle librest reads" do
    manager.trust(certificate, URI_ONE)

    expect(File.read(manager.ca_file)).to be(:include?, certificate.certificate_pem)
  end

  it "hands back nothing for a host it has never seen" do
    expect(manager.certificate_for(URI_ONE)).to be_nil
  end

  it "hands back a session trust as a certificate webkit can be given" do
    manager.trust(certificate, URI_ONE)

    expect(manager.certificate_for(URI_ONE)&.certificate_pem).to be == certificate.certificate_pem
  end

  it "hands back a permanent trust as a certificate webkit can be given" do
    manager.trust(certificate, URI_ONE, permanent: true)

    expect(PlaatFm::Shared::CertificateManager.new.certificate_for(URI_ONE)&.certificate_pem).to be == certificate.certificate_pem
  ensure
    manager.forget(URI_ONE)
  end

  it "keeps a permanent trust after the manager is gone" do
    manager.trust(certificate, URI_ONE, permanent: true)

    expect(PlaatFm::Shared::CertificateManager.new.trusted?(certificate, URI_ONE)).to be == true
  ensure
    manager.forget(URI_ONE)
  end

  it "finds a matching certificate even when an older one is stored for the host" do
    older = Object.new.tap do |item|
      item.define_singleton_method(:unlock) {}
      item.define_singleton_method(:secret) { "an older certificate" }
    end
    pem = certificate.certificate_pem
    matching = Object.new.tap do |item|
      item.define_singleton_method(:unlock) {}
      item.define_singleton_method(:secret) { pem }
    end
    ring = Object.new.tap do |keyring|
      keyring.define_singleton_method(:search) { |_attributes| [older, matching] }
    end
    manager.define_singleton_method(:keyring) { ring }

    expect(manager.trusted?(certificate, URI_ONE)).to be == true
  end
end
