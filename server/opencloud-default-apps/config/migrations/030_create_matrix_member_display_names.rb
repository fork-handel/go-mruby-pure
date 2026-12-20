# frozen_string_literal: true

class CreateMatrixMemberDisplayNames < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_member_display_names do |t|
      t.text :room_id, null: false
      t.text :display_name, null: false
      t.jsonb :member_ids, default: [], null: false
      t.datetime :created_at, precision: nil, null: false
      t.datetime :updated_at, precision: nil, null: false

      t.index %i[room_id display_name], unique: true,
        name: :index_matrix_member_display_names_on_room_id_and_display_name
    end
  end
end
