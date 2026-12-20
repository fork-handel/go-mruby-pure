# frozen_string_literal: true

class CreateMatrixRoomCryptoSettings < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_room_crypto_settings do |t|
      t.text :room_id, null: false
      t.text :algorithm
      t.boolean :only_allow_trusted_devices, default: false, null: false
      t.bigint :session_rotation_period_ms
      t.integer :session_rotation_period_messages

      t.index :room_id, unique: true, name: :index_matrix_room_crypto_settings_on_room_id
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
