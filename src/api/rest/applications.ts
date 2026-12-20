import type ClientBase from '@/api/base';
import type {Constructor} from '@/api/client_types';
import type {Application} from '@/api/rest/types';

export interface ClientApplicationsMix {
    getApplications: () => Promise<Application[]>;
    getApplication: (id: string) => Promise<Application>;
}

const ClientApplications = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getApplications = async () => {
            const {value = []} = await this.get<{value: Application[]}>(this.getGraphUrl('/v1.0/applications'));
            return value;
        };

        getApplication = async (id: string) => {
            return this.get<Application>(this.getGraphUrl(`/v1.0/applications/${id}`));
        };
    };

export default ClientApplications;
