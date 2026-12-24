import type {JSContact} from '@/client/contacts/types';
import {MM_TABLES, OperationType} from '@/constants/database';
import type JmapContactModel from '@/database/models/jmap_contact';
import type {TransformerArgs} from '@/database/operator/base_data_operator';
import {prepareBaseRecord} from '@/database/operator/server_data_operator/transformers';

export type RawContact = JSContact & {remote_id?: string};

const {CONTACT} = MM_TABLES.SERVER;

export const transformContactRecord = ({action, database, value}: TransformerArgs<JmapContactModel, RawContact>) => {
    const raw = value.raw;
    const record = value.record;
    const isCreateAction = action === OperationType.CREATE;
    if (!isCreateAction && !record) {
        throw new Error('Record not found for non create action');
    }

    const fieldsMapper = (contact: JmapContactModel) => {
        contact._raw.id = isCreateAction ? String(raw.id) : record!.id;
        contact.remoteId = raw.remote_id ?? String(raw.id);
        contact.uid = raw.uid;
        contact.kind = raw.kind;
        contact.created = raw.created;
        contact.updated = raw.updated;
        contact.nameFull = raw.name?.full;
        contact.prodId = raw.prodId;
        contact.version = raw.version;
        contact.name = raw.name ?? null;
        contact.nicknames = raw.nicknames ?? null;
        contact.emails = raw.emails ?? null;
        contact.phones = raw.phones ?? null;
        contact.addresses = raw.addresses ?? null;
        contact.onlineServices = raw.onlineServices ?? null;
        contact.media = raw.media ?? null;
        contact.notes = raw.notes ?? null;
        contact.anniversaries = raw.anniversaries ?? null;
        contact.relatedTo = raw.relatedTo ?? null;
        contact.members = raw.members ?? null;
        contact.organizations = raw.organizations ?? null;
        contact.titles = raw.titles ?? null;
        contact.personalInfo = raw.personalInfo ?? null;
        contact.pronouns = raw.pronouns ?? null;
        contact.preferredLanguages = raw.preferredLanguages ?? null;
        contact.schedulingAddresses = raw.schedulingAddresses ?? null;
        contact.links = raw.links ?? null;
        contact.keywords = raw.keywords ?? null;
        contact.addressBookIds = raw.addressBookIds ?? null;
        contact.components = raw.components ?? null;
        contact.calendars = raw.calendars ?? null;
        contact.localizations = raw.localizations ?? null;
        contact.contexts = raw.contexts ?? null;
        contact.cryptoKeys = raw.cryptoKeys ?? null;
        contact.metadata = raw.metadata ?? null;
        contact.privateMetadata = raw.privateMetadata ?? null;
        contact.rawJson = JSON.stringify(raw);
        contact.lastFetchedAt = Date.now();
    };

    return prepareBaseRecord({
        action,
        database,
        tableName: CONTACT,
        value,
        fieldsMapper,
    });
};
