# frozen_string_literal: true

require_relative "../../lib/plaat_fm/shared/auth_machine"
require_relative "../../lib/plaat_fm/shared/certificate_manager"

describe PlaatFm::Shared::AuthMachine do
  let(:machine) { PlaatFm::Shared::AuthMachine.new(certificates: PlaatFm::Shared::CertificateManager.new) }

  it "starts in idle state" do
    expect(machine.state).to be == "idle"
  end

  it "has nil error_message initially" do
    expect(machine.error_message).to be == nil
  end

  it "offers only the events that leave idle" do
    expect(machine.triggerable_events.sort).to be == %i[start]
  end

  it "refuses an event that is not valid from the current state" do
    expect { machine.trigger!(:receive_code) }.to raise_exception(GStateMachine::InvalidState)
  end

  it "reports a refused event rather than changing state" do
    expect(machine.trigger(:receive_code)).to be == false
    expect(machine.state).to be == "idle"
  end
end
