# frozen_string_literal: true

class CreateMatrixRoomMembers < ActiveRecord::Migration[8.0]
  def change
    create_table :matrix_room_members do |t|
      t.text :avatar_url
      t.datetime :created_at, precision: nil, null: false
      t.text :display_name
      t.text :member_id, null: false
      t.text :membership, default: "join", null: false
      t.text :room_id, null: false
      t.datetime :updated_at, precision: nil, null: false
      t.boolean :stripped, default: false, null: false

      t.index %i[room_id member_id], unique: true,
        name: :index_matrix_room_members_on_room_id_and_member_id
      t.index :room_id, name: :index_matrix_room_members_on_room_id
    end
  end
end
