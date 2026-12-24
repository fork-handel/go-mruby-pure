import type Model from '@nozbe/watermelondb/Model';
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

export default interface JmapContactModelInterface extends Model {
    remoteId: string;
    uid: string | undefined;
    kind: string | undefined;
    created: string | undefined;
    updated: string | undefined;
    nameFull: string | undefined;
    prodId: string | undefined;
    version: string | undefined;
    name: JSContactName | null | undefined;
    nicknames: Record<string, JSContactNickname | null> | null | undefined;
    emails: Record<string, JSContactEmailAddress | null> | null | undefined;
    phones: Record<string, JSContactPhone | null> | null | undefined;
    addresses: Record<string, JSContactAddress | null> | null | undefined;
    onlineServices: Record<string, JSContactOnlineService | null> | null | undefined;
    media: Record<string, JSContactMedia | null> | null | undefined;
    notes: Record<string, JSContactNote | null> | null | undefined;
    anniversaries: Record<string, JSContactAnniversary | null> | null | undefined;
    relatedTo: Record<string, JSContactRelatedTo | null> | null | undefined;
    members: Record<string, JSContactMember | null> | null | undefined;
    organizations: Record<string, JSContactOrganization | null> | null | undefined;
    titles: Record<string, JSContactTitle | null> | null | undefined;
    personalInfo: Record<string, JSContactPersonalInfo | null> | null | undefined;
    pronouns: Record<string, JSContactPronouns | null> | null | undefined;
    preferredLanguages: Record<string, JSContactLanguagePref | null> | null | undefined;
    schedulingAddresses: Record<string, JSContactSchedulingAddress | null> | null | undefined;
    links: Record<string, JSContactLink | null> | null | undefined;
    keywords: Record<string, JSContactKeyword | null> | null | undefined;
    addressBookIds: Record<string, boolean> | null | undefined;
    components: unknown[] | null | undefined;
    calendars: Record<string, JSContactCalendar | null> | null | undefined;
    localizations: Record<string, unknown> | null | undefined;
    contexts: string[] | null | undefined;
    cryptoKeys: Record<string, JSContactCryptoKey | null> | null | undefined;
    metadata: Record<string, unknown> | null | undefined;
    privateMetadata: Record<string, unknown> | null | undefined;
    rawJson: string;
    lastFetchedAt: number;

    toContact(): JSContact;
}
