import {Model} from '@nozbe/watermelondb';
import type {Associations} from '@nozbe/watermelondb/Model';
import type {
    JSContact,
    JSContactAddress,
    JSContactAnniversary,
    JSContactCalendar,
    JSContactCryptoKey,
    JSContactEmailAddress,
    JSContactKeyword,
    JSContactLanguagePref,
    JSContactLink,
    JSContactMedia,
    JSContactMember,
    JSContactName,
    JSContactNickname,
    JSContactNote,
    JSContactOnlineService,
    JSContactOrganization,
    JSContactPersonalInfo,
    JSContactPhone,
    JSContactPronouns,
    JSContactRelatedTo,
    JSContactSchedulingAddress,
    JSContactTitle,
} from '@/client/contacts/types';

import {MM_TABLES} from '@/constants/database';
import type JmapContactModelInterface from '@/types/database/models/jmap_contact';

const {CONTACT, CONTACT_ADDRESS_BOOK} = MM_TABLES.SERVER;

/**
 * A JmapContact row ('CONTACT'), shaped by Stalwart's JMAP models
 * (crates/jmap-proto/src/object + crates/calcard/src/jscontact).
 * Accessors read/write the raw record directly (no legacy decorators here).
 */
export default class JmapContactModel extends Model implements JmapContactModelInterface {
    static table = CONTACT;

    static associations: Associations = {
        [CONTACT_ADDRESS_BOOK]: {type: 'has_many', foreignKey: 'contact_id'},
    };

    private get raw() {
        return this._raw as unknown as Record<string, unknown>;
    }

    get remoteId(): string {
        return this.raw.remote_id as string;
    }
    set remoteId(value: string) {
        this._setRaw('remote_id', value as never);
    }
    get uid(): string | undefined {
        return this.raw.uid as string | undefined;
    }
    set uid(value: string | undefined) {
        this._setRaw('uid', value as never);
    }
    get kind(): string | undefined {
        return this.raw.kind as string | undefined;
    }
    set kind(value: string | undefined) {
        this._setRaw('kind', value as never);
    }
    get created(): string | undefined {
        return this.raw.created as string | undefined;
    }
    set created(value: string | undefined) {
        this._setRaw('created', value as never);
    }
    get updated(): string | undefined {
        return this.raw.updated as string | undefined;
    }
    set updated(value: string | undefined) {
        this._setRaw('updated', value as never);
    }
    get nameFull(): string | undefined {
        return this.raw.name_full as string | undefined;
    }
    set nameFull(value: string | undefined) {
        this._setRaw('name_full', value as never);
    }
    get prodId(): string | undefined {
        return this.raw.prod_id as string | undefined;
    }
    set prodId(value: string | undefined) {
        this._setRaw('prod_id', value as never);
    }
    get version(): string | undefined {
        return this.raw.version as string | undefined;
    }
    set version(value: string | undefined) {
        this._setRaw('version', value as never);
    }
    get name(): JSContactName | null {
        try {
            const v = this.raw.name;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as JSContactName | null);
        } catch {
            return null;
        }
    }
    set name(value: JSContactName | null) {
        this._setRaw('name', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get nicknames(): Record<string, JSContactNickname | null> | null {
        try {
            const v = this.raw.nicknames;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactNickname | null> | null);
        } catch {
            return null;
        }
    }
    set nicknames(value: Record<string, JSContactNickname | null> | null) {
        this._setRaw('nicknames', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get emails(): Record<string, JSContactEmailAddress | null> | null {
        try {
            const v = this.raw.emails;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactEmailAddress | null> | null);
        } catch {
            return null;
        }
    }
    set emails(value: Record<string, JSContactEmailAddress | null> | null) {
        this._setRaw('emails', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get phones(): Record<string, JSContactPhone | null> | null {
        try {
            const v = this.raw.phones;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactPhone | null> | null);
        } catch {
            return null;
        }
    }
    set phones(value: Record<string, JSContactPhone | null> | null) {
        this._setRaw('phones', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get addresses(): Record<string, JSContactAddress | null> | null {
        try {
            const v = this.raw.addresses;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactAddress | null> | null);
        } catch {
            return null;
        }
    }
    set addresses(value: Record<string, JSContactAddress | null> | null) {
        this._setRaw('addresses', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get onlineServices(): Record<string, JSContactOnlineService | null> | null {
        try {
            const v = this.raw.online_services;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactOnlineService | null> | null);
        } catch {
            return null;
        }
    }
    set onlineServices(value: Record<string, JSContactOnlineService | null> | null,) {
        this._setRaw(
            'online_services',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get media(): Record<string, JSContactMedia | null> | null {
        try {
            const v = this.raw.media;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactMedia | null> | null);
        } catch {
            return null;
        }
    }
    set media(value: Record<string, JSContactMedia | null> | null) {
        this._setRaw('media', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get notes(): Record<string, JSContactNote | null> | null {
        try {
            const v = this.raw.notes;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactNote | null> | null);
        } catch {
            return null;
        }
    }
    set notes(value: Record<string, JSContactNote | null> | null) {
        this._setRaw('notes', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get anniversaries(): Record<string, JSContactAnniversary | null> | null {
        try {
            const v = this.raw.anniversaries;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactAnniversary | null> | null);
        } catch {
            return null;
        }
    }
    set anniversaries(value: Record<string, JSContactAnniversary | null> | null) {
        this._setRaw(
            'anniversaries',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get relatedTo(): Record<string, JSContactRelatedTo | null> | null {
        try {
            const v = this.raw.related_to;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactRelatedTo | null> | null);
        } catch {
            return null;
        }
    }
    set relatedTo(value: Record<string, JSContactRelatedTo | null> | null) {
        this._setRaw(
            'related_to',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get members(): Record<string, JSContactMember | null> | null {
        try {
            const v = this.raw.members;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactMember | null> | null);
        } catch {
            return null;
        }
    }
    set members(value: Record<string, JSContactMember | null> | null) {
        this._setRaw('members', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get organizations(): Record<string, JSContactOrganization | null> | null {
        try {
            const v = this.raw.organizations;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactOrganization | null> | null);
        } catch {
            return null;
        }
    }
    set organizations(value: Record<string, JSContactOrganization | null> | null,) {
        this._setRaw(
            'organizations',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get titles(): Record<string, JSContactTitle | null> | null {
        try {
            const v = this.raw.titles;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactTitle | null> | null);
        } catch {
            return null;
        }
    }
    set titles(value: Record<string, JSContactTitle | null> | null) {
        this._setRaw('titles', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get personalInfo(): Record<string, JSContactPersonalInfo | null> | null {
        try {
            const v = this.raw.personal_info;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactPersonalInfo | null> | null);
        } catch {
            return null;
        }
    }
    set personalInfo(value: Record<string, JSContactPersonalInfo | null> | null) {
        this._setRaw(
            'personal_info',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get pronouns(): Record<string, JSContactPronouns | null> | null {
        try {
            const v = this.raw.pronouns;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactPronouns | null> | null);
        } catch {
            return null;
        }
    }
    set pronouns(value: Record<string, JSContactPronouns | null> | null) {
        this._setRaw('pronouns', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get preferredLanguages(): Record<string, JSContactLanguagePref | null> | null {
        try {
            const v = this.raw.preferred_languages;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactLanguagePref | null> | null);
        } catch {
            return null;
        }
    }
    set preferredLanguages(value: Record<string, JSContactLanguagePref | null> | null,) {
        this._setRaw(
            'preferred_languages',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get schedulingAddresses(): Record<string, JSContactSchedulingAddress | null> | null {
        try {
            const v = this.raw.scheduling_addresses;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactSchedulingAddress | null> | null);
        } catch {
            return null;
        }
    }
    set schedulingAddresses(value: Record<string, JSContactSchedulingAddress | null> | null,) {
        this._setRaw(
            'scheduling_addresses',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get links(): Record<string, JSContactLink | null> | null {
        try {
            const v = this.raw.links;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactLink | null> | null);
        } catch {
            return null;
        }
    }
    set links(value: Record<string, JSContactLink | null> | null) {
        this._setRaw('links', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get keywords(): Record<string, JSContactKeyword | null> | null {
        try {
            const v = this.raw.keywords;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactKeyword | null> | null);
        } catch {
            return null;
        }
    }
    set keywords(value: Record<string, JSContactKeyword | null> | null) {
        this._setRaw('keywords', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get addressBookIds(): Record<string, boolean> | null {
        try {
            const v = this.raw.address_book_ids;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, boolean> | null);
        } catch {
            return null;
        }
    }
    set addressBookIds(value: Record<string, boolean> | null) {
        this._setRaw(
            'address_book_ids',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get components(): unknown[] | null {
        try {
            const v = this.raw.components;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as unknown[] | null);
        } catch {
            return null;
        }
    }
    set components(value: unknown[] | null) {
        this._setRaw(
            'components',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get calendars(): Record<string, JSContactCalendar | null> | null {
        try {
            const v = this.raw.calendars;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactCalendar | null> | null);
        } catch {
            return null;
        }
    }
    set calendars(value: Record<string, JSContactCalendar | null> | null) {
        this._setRaw('calendars', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get localizations(): Record<string, unknown> | null {
        try {
            const v = this.raw.localizations;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set localizations(value: Record<string, unknown> | null) {
        this._setRaw(
            'localizations',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get contexts(): string[] | null {
        try {
            const v = this.raw.contexts;
            return v === undefined || v === null || v === '' ? null : (JSON.parse(v as string) as string[] | null);
        } catch {
            return null;
        }
    }
    set contexts(value: string[] | null) {
        this._setRaw('contexts', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get cryptoKeys(): Record<string, JSContactCryptoKey | null> | null {
        try {
            const v = this.raw.crypto_keys;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, JSContactCryptoKey | null> | null);
        } catch {
            return null;
        }
    }
    set cryptoKeys(value: Record<string, JSContactCryptoKey | null> | null) {
        this._setRaw(
            'crypto_keys',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get metadata(): Record<string, unknown> | null {
        try {
            const v = this.raw.metadata;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set metadata(value: Record<string, unknown> | null) {
        this._setRaw('metadata', (value === undefined || value === null ? undefined : JSON.stringify(value)) as never);
    }
    get privateMetadata(): Record<string, unknown> | null {
        try {
            const v = this.raw.private_metadata;
            return v === undefined || v === null || v === ''
                ? null
                : (JSON.parse(v as string) as Record<string, unknown> | null);
        } catch {
            return null;
        }
    }
    set privateMetadata(value: Record<string, unknown> | null) {
        this._setRaw(
            'private_metadata',
            (value === undefined || value === null ? undefined : JSON.stringify(value)) as never,
        );
    }
    get rawJson(): string {
        return this.raw.raw_json as string;
    }
    set rawJson(value: string) {
        this._setRaw('raw_json', value as never);
    }
    get lastFetchedAt(): number {
        return this.raw.last_fetched_at as number;
    }
    set lastFetchedAt(value: number) {
        this._setRaw('last_fetched_at', value as never);
    }

    toContact(): JSContact {
        return {
            id: this.remoteId,
            '@type': 'Card',
            uid: this.uid,
            kind: this.kind,
            created: this.created,
            updated: this.updated,
            prodId: this.prodId,
            version: this.version,
            name: this.name,
            nicknames: this.nicknames,
            emails: this.emails,
            phones: this.phones,
            addresses: this.addresses,
            onlineServices: this.onlineServices,
            media: this.media,
            notes: this.notes,
            anniversaries: this.anniversaries,
            relatedTo: this.relatedTo,
            members: this.members,
            organizations: this.organizations,
            titles: this.titles,
            personalInfo: this.personalInfo,
            pronouns: this.pronouns,
            preferredLanguages: this.preferredLanguages,
            schedulingAddresses: this.schedulingAddresses,
            links: this.links,
            keywords: this.keywords,
            addressBookIds: this.addressBookIds,
            components: this.components,
            calendars: this.calendars,
            localizations: this.localizations,
            contexts: this.contexts,
            cryptoKeys: this.cryptoKeys,
            metadata: this.metadata,
            privateMetadata: this.privateMetadata,
        };
    }
}
