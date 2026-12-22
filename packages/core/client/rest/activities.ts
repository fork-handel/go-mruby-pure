import type ClientBase from '@plaatfm/core/client/base';
import type {Constructor} from '@plaatfm/core/client/client_types';
import type {Activity} from '@plaatfm/core/client/rest/types';

export interface ClientActivitiesMix {
    getActivities: (kql: string, limit?: number) => Promise<Activity[]>;
}

const ClientActivities = <TBase extends Constructor<ClientBase>>(superclass: TBase) =>
    class extends superclass {
        getActivities = async (kql: string, limit = 100) => {
            const params = new URLSearchParams({kql, $top: String(limit)});
            const {value = []} = await this.get<{value: Activity[]}>(
                this.getGraphUrl(`/v1beta1/extensions/org.libregraph/activities?${params}`),
            );
            return value;
        };
    };

export default ClientActivities;
