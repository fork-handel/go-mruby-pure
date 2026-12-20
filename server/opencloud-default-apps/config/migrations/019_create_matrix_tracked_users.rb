# frozen_string_literal: true

class CreateMatrixTrackedUsers < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_tracked_users do |t|
      t.text :matrix_user_id, null: false
      t.boolean :dirty, default: true, null: false

      t.index :matrix_user_id, unique: true, name: :index_matrix_tracked_users_on_matrix_user_id
      t.index :dirty, name: :index_matrix_tracked_users_on_dirty
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
