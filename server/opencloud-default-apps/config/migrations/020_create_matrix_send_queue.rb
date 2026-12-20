# frozen_string_literal: true

class CreateMatrixSendQueue < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_send_queue do |t|
      t.text :room_id, null: false
      t.text :transaction_id, null: false
      t.text :event_type, null: false
      t.jsonb :content, default: {}, null: false
      t.integer :priority, default: 0, null: false
      t.jsonb :wedge_reason
      t.bigint :enqueued_at, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id transaction_id], unique: true,
        name: :index_matrix_send_queue_on_room_id_and_transaction_id
      t.index %i[priority enqueued_at], name: :index_matrix_send_queue_on_priority_and_enqueued_at
    end
  end
end
