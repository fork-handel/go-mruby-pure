import BaseDataOperator from '@/database/operator/base_data_operator';
import UserHandler, {type UserHandlerMix} from '@/database/operator/server_data_operator/handlers/user';
import ProjectHandler, {type ProjectHandlerMix} from '@/database/operator/server_data_operator/handlers/project';
import ProjectViewHandler, {
    type ProjectViewHandlerMix,
} from '@/database/operator/server_data_operator/handlers/project_view';
import LabelHandler, {type LabelHandlerMix} from '@/database/operator/server_data_operator/handlers/label';
import BucketHandler, {type BucketHandlerMix} from '@/database/operator/server_data_operator/handlers/bucket';
import TaskHandler, {type TaskHandlerMix} from '@/database/operator/server_data_operator/handlers/task';
import TaskLabelHandler, {type TaskLabelHandlerMix} from '@/database/operator/server_data_operator/handlers/task_label';
import TaskAssigneeHandler, {
    type TaskAssigneeHandlerMix,
} from '@/database/operator/server_data_operator/handlers/task_assignee';
import TaskRelationHandler, {
    type TaskRelationHandlerMix,
} from '@/database/operator/server_data_operator/handlers/task_relation';
import TaskPositionHandler, {
    type TaskPositionHandlerMix,
} from '@/database/operator/server_data_operator/handlers/task_position';
import TaskBucketHandler, {
    type TaskBucketHandlerMix,
} from '@/database/operator/server_data_operator/handlers/task_bucket';
import JmapAddressBookHandler, {
    type JmapAddressBookHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_address_book';
import JmapContactHandler, {
    type JmapContactHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_contact';
import JmapContactAddressBookHandler, {
    type JmapContactAddressBookHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_contact_address_book';
import JmapMailboxHandler, {
    type JmapMailboxHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_mailbox';
import JmapEmailHandler, {type JmapEmailHandlerMix} from '@/database/operator/server_data_operator/handlers/jmap_email';
import JmapEmailMailboxHandler, {
    type JmapEmailMailboxHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_email_mailbox';
import JmapThreadHandler, {
    type JmapThreadHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_thread';
import JmapEmailSubmissionHandler, {
    type JmapEmailSubmissionHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_email_submission';
import JmapIdentityHandler, {
    type JmapIdentityHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_identity';
import JmapVacationResponseHandler, {
    type JmapVacationResponseHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_vacation_response';
import JmapCalendarHandler, {
    type JmapCalendarHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_calendar';
import JmapCalendarEventHandler, {
    type JmapCalendarEventHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_calendar_event';
import JmapCalendarEventCalendarHandler, {
    type JmapCalendarEventCalendarHandlerMix,
} from '@/database/operator/server_data_operator/handlers/jmap_calendar_event_calendar';
import mix from '@/utils/mix';

interface ServerDataOperator
    extends BaseDataOperator,
        UserHandlerMix,
        ProjectHandlerMix,
        ProjectViewHandlerMix,
        LabelHandlerMix,
        BucketHandlerMix,
        TaskHandlerMix,
        TaskLabelHandlerMix,
        TaskAssigneeHandlerMix,
        TaskRelationHandlerMix,
        TaskPositionHandlerMix,
        TaskBucketHandlerMix,
        JmapAddressBookHandlerMix,
        JmapContactHandlerMix,
        JmapContactAddressBookHandlerMix,
        JmapMailboxHandlerMix,
        JmapEmailHandlerMix,
        JmapEmailMailboxHandlerMix,
        JmapThreadHandlerMix,
        JmapEmailSubmissionHandlerMix,
        JmapIdentityHandlerMix,
        JmapVacationResponseHandlerMix,
        JmapCalendarHandlerMix,
        JmapCalendarEventHandlerMix,
        JmapCalendarEventCalendarHandlerMix {}

class ServerDataOperator extends mix(BaseDataOperator).with(
    UserHandler,
    ProjectHandler,
    ProjectViewHandler,
    LabelHandler,
    BucketHandler,
    TaskHandler,
    TaskLabelHandler,
    TaskAssigneeHandler,
    TaskRelationHandler,
    TaskPositionHandler,
    TaskBucketHandler,
    JmapAddressBookHandler,
    JmapContactHandler,
    JmapContactAddressBookHandler,
    JmapMailboxHandler,
    JmapEmailHandler,
    JmapEmailMailboxHandler,
    JmapThreadHandler,
    JmapEmailSubmissionHandler,
    JmapIdentityHandler,
    JmapVacationResponseHandler,
    JmapCalendarHandler,
    JmapCalendarEventHandler,
    JmapCalendarEventCalendarHandler,
) {}

export default ServerDataOperator;
