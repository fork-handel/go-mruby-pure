# frozen_string_literal: true

class CreateMatrixDevices < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_devices do |t|
      t.text :matrix_user_id, null: false
      t.text :device_id, null: false
      t.text :identity_key
      t.text :fingerprint
      t.jsonb :algorithms, default: [], null: false
      t.jsonb :keys, default: {}, null: false
      t.jsonb :signatures, default: {}, null: false
      t.text :display_name
      t.text :trust_state, default: "unset", null: false
      t.boolean :deleted, default: false, null: false
      t.boolean :withheld_code_sent, default: false, null: false
      t.bigint :last_seen_ts
      t.text :last_seen_ip
      t.bigint :first_seen_at

      t.index %i[matrix_user_id device_id], unique: true,
        name: :index_matrix_devices_on_matrix_user_id_and_device_id
      t.index :matrix_user_id, name: :index_matrix_devices_on_matrix_user_id
      t.index :identity_key, name: :index_matrix_devices_on_identity_key
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
