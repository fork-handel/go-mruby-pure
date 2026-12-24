// JMAP wire types for contacts, following Stalwart's models:
//   AddressBook  — crates/jmap-proto/src/object/addressbook.rs
//   ContactCard  — crates/jmap-proto/src/object/contact.rs (JSContactValue over JSContact)
//   JSContact    — crates/calcard/src/jscontact (RFC 9496 JSContact object)
// JMAP ids are strings on the wire (Stalwart's numeric Id serialises as one).

export type JmapId = string;

export interface AddressBookRights {
    mayRead?: boolean;
    mayWrite?: boolean;
    mayShare?: boolean;
    mayDelete?: boolean;
    maySetMetadata?: boolean;
    [key: string]: unknown;
}

export interface AddressBook {
    id: JmapId;
    name: string;
    description?: string | null;
    sortOrder?: number | null;
    isDefault?: boolean | null;
    isSubscribed?: boolean | null;
    /** Map of principal id → rights that principal has. */
    shareWith?: Record<string, string[]> | null;
    myRights?: AddressBookRights | null;
    [key: string]: unknown;
}

export interface JSContactName {
    full?: string;
    given?: string[];
    surname?: string[];
    surname2?: string[];
    initials?: string[];
    components?: Array<{value: string; kind?: string; phonetic?: string}>;
    phonetic?: Record<string, string>;
    [key: string]: unknown;
}

export interface JSContactNickname {
    name: string;
    contexts?: string[];
    [key: string]: unknown;
}

export interface JSContactEmailAddress {
    value: string;
    contexts?: string[];
    label?: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactPhone {
    value: string;
    contexts?: string[];
    label?: string;
    features?: string[];
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactAddress {
    components?: Array<{value: string; kind?: string; phonetic?: string}>;
    countryCode?: string;
    locality?: string;
    region?: string;
    postcode?: string;
    street?: string;
    contexts?: string[];
    label?: string;
    pref?: number;
    timeZone?: string;
    [key: string]: unknown;
}

export interface JSContactOnlineService {
    value: string;
    service?: string;
    contexts?: string[];
    label?: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactMedia {
    uri: string;
    mediaType?: string;
    blobId?: string;
    name?: string;
    size?: number;
    contexts?: string[];
    label?: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactNote {
    note: string;
    created?: string;
    [key: string]: unknown;
}

export interface JSContactAnniversary {
    date?: string;
    text?: string;
    [key: string]: unknown;
}

export interface JSContactRelatedTo {
    uri: string;
    relation: string[];
    label?: string;
    [key: string]: unknown;
}

export interface JSContactMember {
    name?: string;
    members?: Record<string, JSContactMember | null>;
    [key: string]: unknown;
}

export interface JSContactOrganization {
    name: string;
    units?: string[];
    [key: string]: unknown;
}

export interface JSContactTitle {
    title: string;
    organizationId?: string;
    contexts?: string[];
    [key: string]: unknown;
}

export interface JSContactPersonalInfo {
    value: string;
    contexts?: string[];
    [key: string]: unknown;
}

export interface JSContactPronouns {
    value: string;
    grammar?: string;
    phonetic?: string;
    [key: string]: unknown;
}

export interface JSContactLanguagePref {
    value: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactSchedulingAddress {
    value: string;
    contexts?: string[];
    label?: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactLink {
    uri: string;
    contexts?: string[];
    label?: string;
    pref?: number;
    [key: string]: unknown;
}

export interface JSContactKeyword {
    value: string;
    contexts?: string[];
    [key: string]: unknown;
}

export interface JSContactCalendar {
    calendars?: string[];
    calendarScale?: string;
    [key: string]: unknown;
}

export interface JSContactCryptoKey {
    uri?: string;
    key?: string;
    mediaType?: string;
    [key: string]: unknown;
}

/** A JSContact card (Stalwart `ContactCard`): an open JSON object keyed by JSContact property names. */
export interface JSContact {
    '@type'?: 'Card';
    id: JmapId;
    uid?: string;
    version?: string;
    prodId?: string;
    kind?: string;
    created?: string;
    updated?: string;
    name?: JSContactName | null;
    nicknames?: Record<string, JSContactNickname | null> | null;
    emails?: Record<string, JSContactEmailAddress | null> | null;
    phones?: Record<string, JSContactPhone | null> | null;
    addresses?: Record<string, JSContactAddress | null> | null;
    onlineServices?: Record<string, JSContactOnlineService | null> | null;
    media?: Record<string, JSContactMedia | null> | null;
    notes?: Record<string, JSContactNote | null> | null;
    anniversaries?: Record<string, JSContactAnniversary | null> | null;
    relatedTo?: Record<string, JSContactRelatedTo | null> | null;
    members?: Record<string, JSContactMember | null> | null;
    organizations?: Record<string, JSContactOrganization | null> | null;
    titles?: Record<string, JSContactTitle | null> | null;
    personalInfo?: Record<string, JSContactPersonalInfo | null> | null;
    pronouns?: Record<string, JSContactPronouns | null> | null;
    preferredLanguages?: Record<string, JSContactLanguagePref | null> | null;
    schedulingAddresses?: Record<string, JSContactSchedulingAddress | null> | null;
    links?: Record<string, JSContactLink | null> | null;
    keywords?: Record<string, JSContactKeyword | null> | null;
    addressBookIds?: Record<string, boolean> | null;
    components?: unknown[] | null;
    calendars?: Record<string, JSContactCalendar | null> | null;
    localizations?: Record<string, unknown> | null;
    contexts?: string[] | null;
    cryptoKeys?: Record<string, JSContactCryptoKey | null> | null;
    metadata?: Record<string, unknown> | null;
    privateMetadata?: Record<string, unknown> | null;
    [key: string]: unknown;
}
