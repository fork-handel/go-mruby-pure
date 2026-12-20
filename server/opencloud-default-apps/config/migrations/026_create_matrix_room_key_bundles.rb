# frozen_string_literal: true

class CreateMatrixRoomKeyBundles < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_room_key_bundles do |t|
      t.text :room_id, null: false
      t.text :sender_user_id
      t.text :state, default: "pending", null: false
      t.jsonb :bundle

      t.index %i[room_id sender_user_id], unique: true,
        name: :index_matrix_room_key_bundles_on_room_id_and_sender_user_id
      t.index :state, name: :index_matrix_room_key_bundles_on_state
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
