# frozen_string_literal: true

require_relative "../lib/http"

describe HTTP do
  it "runs a single http request" do
    status, body = HTTP.new.get("https://example.com")

    expect(status).to be == 200
    expect(body.empty?).to be == false
  end

  with "content-type form" do
    let(:content_type) { HTTP::Request::FORM_CONTENT_TYPE }
    let(:body) { Hash.new }

    it "runs a single http request" do
      status, body = HTTP.new.get("https://example.com", content_type: content_type, body: body)

      expect(status).to be == 200
      expect(body.empty?).to be == false
    end
  end

  with "content-type as json" do
    let(:content_type) { HTTP::Request::JSON_CONTENT_TYPE }
    let(:body) { Hash.new }

    it "runs a single http request" do
      status, body = HTTP.new.get("https://example.com", content_type: content_type, body: body)

      expect(status).to be == 200
      expect(body.empty?).to be == false
    end
  end

  with "tls" do
    let(:server) { ENV.fetch("PLAAT_FM_TEST_SERVER", "https://127.0.0.1:18473") }

    it "refuses a certificate no trust store knows" do
      expect do
        HTTP.new.get("#{server}/.well-known/openid-configuration")
      end.to raise_exception(HTTP::CertificateError)
    end
  end
end
