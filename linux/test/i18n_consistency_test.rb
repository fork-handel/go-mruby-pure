# frozen_string_literal: true

require "fileutils"

describe "i18n consistency" do
  let(:root) { File.expand_path("..", __dir__) }
  let(:potfiles_path) { File.join(root, "po", "POTFILES.in") }
  let(:linguas_path) { File.join(root, "po", "LINGUAS") }

  it "lists existing source files in POTFILES.in" do
    expect(File).to be(:exist?, potfiles_path)
    lines = File.readlines(potfiles_path)
    files = lines.map { |l| l.sub(/#.*$/, "").strip }.reject(&:empty?)
    expect(files).not.to be(:empty?)
    files.each do |rel|
      expect(File.exist?(File.join(root, rel))).to be == true
    end
  end

  it "has a .po file for every language listed in LINGUAS" do
    expect(File).to be(:exist?, linguas_path)
    langs = File.readlines(linguas_path)
      .map { |l| l.sub(/#.*$/, "").strip }
      .reject(&:empty?)
    langs.each do |lang|
      po = File.join(root, "po", "#{lang}.po")
      expect(File.exist?(po)).to be == true
    end
  end
end
