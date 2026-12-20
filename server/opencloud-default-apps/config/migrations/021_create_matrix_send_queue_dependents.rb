# frozen_string_literal: true

class CreateMatrixSendQueueDependents < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_send_queue_dependents do |t|
      t.text :room_id, null: false
      t.text :parent_transaction_id, null: false
      t.text :own_transaction_id, null: false
      t.jsonb :parent_key
      t.text :kind, null: false
      t.jsonb :content, default: {}, null: false
      t.bigint :enqueued_at, null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index :own_transaction_id, unique: true,
        name: :index_matrix_send_queue_dependents_on_own_transaction_id
      t.index :parent_transaction_id,
        name: :index_matrix_send_queue_dependents_on_parent_transaction_id
    end
  end
end
