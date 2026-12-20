# frozen_string_literal: true

class CreateMatrixAccountData < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_account_data do |t|
      t.text :room_id, default: "", null: false
      t.text :event_type, null: false
      t.jsonb :content, default: {}, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id event_type], unique: true,
        name: :index_matrix_account_data_on_room_id_and_event_type
    end
  end
end
