# frozen_string_literal: true

class CreateMatrixKv < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_kv do |t|
      t.text :key, null: false
      t.jsonb :value

      t.index :key, unique: true, name: :index_matrix_kv_on_key
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
