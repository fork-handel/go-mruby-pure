import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {Drive} from '@plaatfm/core/client/rest/types';

export interface ClientDrivesMix {
    getDrives: () => Promise<Drive[]>;
    getDrive: (id: string) => Promise<Drive>;
    getAllDrives: () => Promise<Drive[]>;
    createDrive: (data: {name: string; quota?: {total?: number}; description?: string}) => Promise<Drive>;
    updateDrive: (
        id: string,
        data: {
            name?: string;
            description?: string;
            quota?: {total?: number};
            special?: {specialFolder: {name: 'image' | 'readme'}; id: string | null}[];
        },
        extraHeaders?: Record<string, string>,
    ) => Promise<Drive>;
    disableDrive: (id: string) => Promise<any>;
    deleteDrive: (id: string) => Promise<any>;
    restoreDrive: (id: string, name: string) => Promise<Drive>;
}

export const isDriveDisabled = (drive: Drive) => drive.root?.deleted?.state === 'trashed';
export const spaceSpecial = (drive: Drive, name: 'image' | 'readme') =>
    drive.special?.find((s) => s.specialFolder?.name === name);
export const personalDrive = (drives: Drive[]) => drives.find((d) => d.driveType === 'personal');

export const isPersonalDrive = (drive: Drive) => drive.driveType === 'personal';
export const isProjectDrive = (drive: Drive) => drive.driveType === 'project';
export const isShareDrive = (drive: Drive) => drive.driveType === 'share';
export const isMountPointDrive = (drive: Drive) => drive.driveType === 'mountpoint';

const ClientDrives = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getDrives = async () => {
            const {value = []} = await this.get<{value: Drive[]}>(this.getGraphUrl('/v1.0/me/drives'));
            return value;
        };

        getDrive = async (id: string) => {
            return this.get<Drive>(this.getGraphUrl(`/v1.0/drives/${id}`));
        };

        getAllDrives = async () => {
            const {value = []} = await this.get<{value: Drive[]}>(this.getGraphUrl('/v1.0/drives'));
            return value;
        };

        createDrive = async (data: {name: string; quota?: {total?: number}; description?: string}) => {
            return this.post<Drive>(this.getGraphUrl('/v1.0/drives'), {body: data});
        };

        updateDrive = async (
            id: string,
            data: {
                name?: string;
                description?: string;
                quota?: {total?: number};
                special?: {specialFolder: {name: 'image' | 'readme'}; id: string | null}[];
            },
            extraHeaders?: Record<string, string>,
        ) => {
            return this.patch<Drive>(this.getGraphUrl(`/v1.0/drives/${id}`), {body: data, headers: extraHeaders});
        };

        disableDrive = async (id: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/drives/${id}`), {method: 'delete'});
        };

        deleteDrive = async (id: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/drives/${id}`), {method: 'delete', headers: {Purge: 'T'}});
        };

        restoreDrive = async (id: string, name: string) => {
            return this.updateDrive(id, {name}, {Restore: 'true'});
        };
    };

export default ClientDrives;
