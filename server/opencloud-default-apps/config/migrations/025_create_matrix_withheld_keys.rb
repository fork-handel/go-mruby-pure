# frozen_string_literal: true

class CreateMatrixWithheldKeys < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_withheld_keys do |t|
      t.text :room_id, null: false
      t.text :session_id, null: false
      t.text :sender_key
      t.text :code, null: false
      t.text :reason

      t.index :session_id, unique: true, name: :index_matrix_withheld_keys_on_session_id
      t.index :room_id, name: :index_matrix_withheld_keys_on_room_id
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
