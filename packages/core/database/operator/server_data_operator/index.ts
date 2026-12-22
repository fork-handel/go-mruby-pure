// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

import ServerDataOperatorBase from '@plaatfm/core/database/operator/server_data_operator/handlers';
import ActivityHandler, {type ActivityHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/activity';
import ApplicationHandler, {
    type ApplicationHandlerMix,
} from '@plaatfm/core/database/operator/server_data_operator/handlers/application';
import DriveHandler, {type DriveHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/drive';
import GroupHandler, {type GroupHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/group';
import PreferenceHandler, {
    type PreferenceHandlerMix,
} from '@plaatfm/core/database/operator/server_data_operator/handlers/preference';
import ResourceHandler, {type ResourceHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/resource';
import RoleHandler, {type RoleHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/role';
import ShareHandler, {type ShareHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/share';
import TagHandler, {type TagHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/tag';
import UserHandler, {type UserHandlerMix} from '@plaatfm/core/database/operator/server_data_operator/handlers/user';
import mix from '@plaatfm/core/utils/mix';

interface ServerDataOperator
    extends ActivityHandlerMix,
        ApplicationHandlerMix,
        DriveHandlerMix,
        GroupHandlerMix,
        PreferenceHandlerMix,
        ResourceHandlerMix,
        RoleHandlerMix,
        ShareHandlerMix,
        ServerDataOperatorBase,
        TagHandlerMix,
        UserHandlerMix {}

class ServerDataOperator extends mix(ServerDataOperatorBase).with(
    ActivityHandler,
    ApplicationHandler,
    DriveHandler,
    GroupHandler,
    PreferenceHandler,
    ResourceHandler,
    RoleHandler,
    ShareHandler,
    TagHandler,
    UserHandler,
) {}

export default ServerDataOperator;
