import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';

export interface ClientTagsMix {
    getTags: () => Promise<string[]>;
    assignTags: (resourceId: string, tags: string[]) => Promise<any>;
    unassignTags: (resourceId: string, tags: string[]) => Promise<any>;
}

const ClientTags = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getTags = async () => {
            const {value = []} = await this.get<{value: string[]}>(
                this.getGraphUrl('/v1.0/extensions/org.libregraph/tags'),
            );
            return value;
        };

        assignTags = async (resourceId: string, tags: string[]) => {
            return this.doFetch(this.getGraphUrl('/v1.0/extensions/org.libregraph/tags'), {
                method: 'put',
                body: {resourceId, tags},
            });
        };

        unassignTags = async (resourceId: string, tags: string[]) => {
            return this.doFetch(this.getGraphUrl('/v1.0/extensions/org.libregraph/tags'), {
                method: 'delete',
                body: {resourceId, tags},
            });
        };
    };

export default ClientTags;
