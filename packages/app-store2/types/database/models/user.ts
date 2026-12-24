import type Model from '@nozbe/watermelondb/Model';
import type {User} from '@/client/tasks/types';

export default interface VikunjaUserModelInterface extends Model {
    remoteId: number;
    username: string;
    name: string | undefined;
    email: string | undefined;
    botOwnerId: number | undefined;
    botOwner: User | null | undefined;
    created: string | undefined;
    updated: string | undefined;
    rawJson: string;
    lastFetchedAt: number;
}
