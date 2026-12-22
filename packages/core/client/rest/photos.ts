import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export interface ClientPhotosMix {
    ownPhotoSource: () => {uri: string; headers: Record<string, string>};
    userPhotoSource: (userId: string) => {uri: string; headers: Record<string, string>};
    deleteOwnUserPhoto: () => Promise<any>;
    updateOwnUserPhoto: (body: BodyInit, mime?: string) => Promise<any>;
}

const ClientPhotos = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        ownPhotoSource = () => ({
            uri: this.getGraphUrl('/v1.0/me/photo/$value'),
            headers: this.getRequestHeaders('get') as Record<string, string>,
        });

        userPhotoSource = (userId: string) => ({
            uri: this.getGraphUrl(`/v1.0/users/${encodeURIComponent(userId)}/photo/$value`),
            headers: this.getRequestHeaders('get') as Record<string, string>,
        });

        deleteOwnUserPhoto = async () => {
            return this.doFetch(this.getGraphUrl('/v1.0/me/photo/$value'), {method: 'delete'});
        };

        updateOwnUserPhoto = async (body: BodyInit, mime = 'image/jpeg') => {
            return this.doFetch(this.getGraphUrl('/v1.0/me/photo/$value'), {
                method: 'PATCH' as any,
                headers: {'Content-Type': mime},
                body: body as any,
            } as any);
        };
    };

export default ClientPhotos;
