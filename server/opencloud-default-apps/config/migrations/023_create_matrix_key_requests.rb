# frozen_string_literal: true

class CreateMatrixKeyRequests < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_key_requests do |t|
      t.text :request_id, null: false
      t.boolean :sent_out, default: false, null: false
      t.jsonb :info, default: {}, null: false
      t.jsonb :content, default: {}, null: false

      t.index :request_id, unique: true, name: :index_matrix_key_requests_on_request_id
      t.index :sent_out, name: :index_matrix_key_requests_on_sent_out
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
