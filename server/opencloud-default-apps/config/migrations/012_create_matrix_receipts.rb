# frozen_string_literal: true

class CreateMatrixReceipts < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_receipts do |t|
      t.text :room_id, null: false
      t.text :member_id, null: false
      t.text :receipt_type, default: "m.read", null: false
      t.text :thread_id, default: "main", null: false
      t.text :event_id, null: false
      t.bigint :receipt_ts
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id member_id receipt_type thread_id], unique: true,
        name: :index_matrix_receipts_on_room_member_type_and_thread
      t.index %i[room_id event_id], name: :index_matrix_receipts_on_room_id_and_event_id
    end
  end
end
