# frozen_string_literal: true

class CreateMatrixVerificationFlows < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_verification_flows do |t|
      t.text :flow_id, null: false
      t.text :other_user_id, null: false
      t.text :other_device_id
      t.text :room_id
      t.boolean :own, default: false, null: false
      t.boolean :started_by_us, default: false, null: false
      t.text :state, null: false
      t.jsonb :methods_offered, default: [], null: false
      t.text :verification_method
      t.text :key_agreement_protocol
      t.text :hash_method
      t.text :message_authentication_code
      t.text :commitment
      t.text :their_key
      t.jsonb :their_keys, default: {}, null: false
      t.jsonb :emoji, default: [], null: false
      t.jsonb :decimals, default: [], null: false
      t.text :cancel_code
      t.text :cancel_reason

      t.index :flow_id, unique: true, name: :matrix_verification_flows_flow_id_index
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
