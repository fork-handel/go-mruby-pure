# frozen_string_literal: true

class CreateMatrixMedia < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_media do |t|
      t.text :uri, null: false
      t.text :format, default: "file", null: false
      t.binary :data, null: false
      t.bigint :last_access, null: false
      t.boolean :ignore_policy, default: false, null: false

      t.index %i[uri format], unique: true, name: :index_matrix_media_on_uri_and_format
      t.index :last_access, name: :index_matrix_media_on_last_access
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
