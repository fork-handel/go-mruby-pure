# frozen_string_literal: true

class CreateMatrixGlobalProfiles < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_global_profiles do |t|
      t.text :matrix_user_id, null: false
      t.text :display_name
      t.text :avatar_url

      t.index :matrix_user_id, unique: true, name: :index_matrix_global_profiles_on_matrix_user_id
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false
    end
  end
end
