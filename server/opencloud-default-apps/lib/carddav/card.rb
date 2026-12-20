# frozen_string_literal: true

require "vcard"

require_relative "representation"
require_relative "submit"

module CardDAV
  # The accessors are gnome-contacts' chunks, over what the vcard gem decoded.
  class Card < Representation
    include Submit

    FAVORITE = "Favorites"

    # ADR's seven components, as a caller building one spells them.
    ADDRESS_KEYS = %w[po_box extension street locality region postal_code country].freeze

    PHOTO = "PHOTO"

    IF_MATCH = "if-match"

    CATEGORIES = "CATEGORIES"

    UID = "UID"

    VCF = ".vcf"

    def href = @resource.reference.path

    def name = ::File.basename(href.to_s, VCF)

    def uid = value.value(UID)

    def full_name = value.name&.fullname

    def structured_name
      name = value.name

      if name
        {
          family_name: name.family,
          given_name: name.given,
          additional_names: name.additional,
          prefixes: name.prefix,
          suffixes: name.suffix
        }
      end
    end

    def nicknames = Array(value.nicknames)

    def email_addresses
      value.emails.map do |email|
        {value: email.to_s, type: Array(email.location)}
      end
    end

    def phone_numbers
      value.telephones.map do |telephone|
        {value: telephone.to_s, type: Array(telephone.location)}
      end
    end

    def urls = value.urls.map(&:uri)

    def postal_addresses
      value.addresses.map do |address|
        {
          po_box: address.pobox,
          extension: address.extended,
          street: address.street,
          locality: address.locality,
          region: address.region,
          postal_code: address.postalcode,
          country: address.country,
          type: Array(address.location)
        }
      end
    end

    def roles
      organisation = Array(value.org).first
      title = value.title

      if organisation || title
        [{organisation_name: organisation.to_s, title: title.to_s}]
      else
        []
      end
    end

    def birthday = value.birthday

    def note = value.note

    def categories = Array(value.categories)

    def favorite? = categories.any?{_1.to_s.casecmp?(FAVORITE)}

    def avatar
      field = value.field(PHOTO)

      if field
        {
          media_type: Array(field.pvalues("TYPE")).first,
          data: field.value_raw,
          bytes: field.value
        }
      end
    end

    def favorited(value)
      kept = categories.reject{_1.to_s.casecmp?(FAVORITE)}
      if value
        kept += [FAVORITE]
      end

      card = self.value
      card.delete_if{|field| field.name == CATEGORIES}

      ::Vcard::Vcard::Maker.make2(card) do |maker|
        unless kept.empty?
          maker.add_field(::Vcard::DirectoryInfo::Field.create(CATEGORIES, kept.join(",")))
        end
      end
    end

    def update(vcard) = submit(Card, conditional, vcard)

    def delete = discard(Card, conditional)

    def conditional
      etag = self.etag

      if etag
        @resource.with(headers: {IF_MATCH => etag.to_s})
      else
        @resource
      end
    end

    # The card as data, in the parser's own spelling: nothing renamed and nothing
    # derived, so a caller that wants initials or a data uri builds them from this.
    # `bytes` is left off the avatar because it is the decoded binary.
    def to_h(avatar: true)
      {
        name: name,
        uid: uid,
        full_name: full_name,
        structured_name: structured_name,
        nicknames: nicknames,
        email_addresses: email_addresses,
        phone_numbers: phone_numbers,
        urls: urls.map(&:to_s),
        roles: roles,
        postal_addresses: postal_addresses,
        birthday: birthday,
        note: note,
        categories: categories,
        favorite: favorite?
      }.then do |card|
        if avatar
          card.merge(avatar: self.avatar&.slice(:media_type, :data))
        else
          card
        end
      end
    end

    def deconstruct_keys(_keys)
      {
        uid: uid,
        full_name: full_name,
        structured_name: structured_name,
        favorite: favorite?
      }
    end
  end
end
