import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {DriveItem} from '@plaatfm/core/client/rest/types';

export interface ClientDriveItemsMix {
    getDriveItem: (driveId: string, itemId: string) => Promise<DriveItem>;
    getSharedWithMe: () => Promise<DriveItem[]>;
    getSharedByMe: () => Promise<DriveItem[]>;
    followDriveItem: (itemId: string) => Promise<any>;
    unfollowDriveItem: (itemId: string) => Promise<any>;
    mountShare: (driveId: string, name: string, remoteItemId: string) => Promise<{id: string}>;
    unmountShare: (driveId: string, itemId: string) => Promise<any>;
    setShareHidden: (driveId: string, itemId: string, hidden: boolean) => Promise<DriveItem>;
}

const ClientDriveItems = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getDriveItem = async (driveId: string, itemId: string) => {
            return this.get<DriveItem>(this.getGraphUrl(`/v1beta1/drives/${driveId}/items/${itemId}`));
        };

        getSharedWithMe = async () => {
            const {value = []} = await this.get<{value: DriveItem[]}>(
                this.getGraphUrl('/v1beta1/me/drive/sharedWithMe'),
            );
            return value;
        };

        getSharedByMe = async () => {
            const {value = []} = await this.get<{value: DriveItem[]}>(this.getGraphUrl('/v1beta1/me/drive/sharedByMe'));
            return value;
        };

        followDriveItem = async (itemId: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/me/drive/items/${encodeURIComponent(itemId)}/follow`), {
                method: 'post',
            });
        };

        unfollowDriveItem = async (itemId: string) => {
            return this.doFetch(this.getGraphUrl(`/v1.0/me/drive/following/${encodeURIComponent(itemId)}`), {
                method: 'delete',
            });
        };

        mountShare = async (driveId: string, name: string, remoteItemId: string) => {
            return this.post<{id: string}>(this.getGraphUrl(`/v1beta1/drives/${driveId}/root/children`), {
                body: {name, remoteItem: {id: remoteItemId}},
            });
        };

        unmountShare = async (driveId: string, itemId: string) => {
            return this.doFetch(this.getGraphUrl(`/v1beta1/drives/${driveId}/items/${itemId}`), {method: 'delete'});
        };

        setShareHidden = async (driveId: string, itemId: string, hidden: boolean) => {
            return this.patch<DriveItem>(this.getGraphUrl(`/v1beta1/drives/${driveId}/items/${itemId}`), {
                body: {'@UI.Hidden': hidden},
            });
        };
    };

export default ClientDriveItems;
