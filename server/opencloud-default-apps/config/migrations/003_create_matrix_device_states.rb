# frozen_string_literal: true

class CreateMatrixDeviceStates < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_device_states do |t|
      t.text :account_pickle, null: false
      t.datetime :created_at, precision: nil, null: false
      t.boolean :keys_published, default: false, null: false
      t.integer :otk_count, default: 0, null: false
      t.datetime :updated_at, precision: nil, null: false
      t.boolean :dehydrated, default: false, null: false
      t.bigint :creation_local_time
      t.bigint :fallback_key_created_at
    end
  end
end
