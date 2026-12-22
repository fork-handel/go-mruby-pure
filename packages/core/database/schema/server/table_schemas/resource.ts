import {tableSchema} from '@nozbe/watermelondb';

import {MM_TABLES} from '@plaatfm/core/constants/database';

const {RESOURCE} = MM_TABLES.SERVER;

export default tableSchema({
    name: RESOURCE,
    columns: [
        // DriveItem core (libregraph DriveItem)
        {name: 'remote_id', type: 'string', isIndexed: true},
        {name: 'drive_id', type: 'string', isIndexed: true},
        {name: 'parent_remote_id', type: 'string', isOptional: true, isIndexed: true},
        {name: 'parent_path', type: 'string', isOptional: true},
        {name: 'parent_reference', type: 'string', isOptional: true}, // json ItemReference
        {name: 'path', type: 'string', isIndexed: true},
        {name: 'name', type: 'string', isOptional: true},
        {name: 'description', type: 'string', isOptional: true},
        {name: 'etag', type: 'string', isOptional: true},
        {name: 'ctag', type: 'string', isOptional: true},
        {name: 'size', type: 'number', isOptional: true},
        {name: 'web_dav_url', type: 'string', isOptional: true},
        {name: 'web_url', type: 'string', isOptional: true},
        {name: 'content', type: 'string', isOptional: true},
        {name: 'download_url', type: 'string', isOptional: true},
        {name: 'mime_type', type: 'string', isOptional: true},
        {name: 'is_folder', type: 'boolean', isIndexed: true},
        {name: 'created_date_time', type: 'number', isOptional: true},
        {name: 'last_modified_date_time', type: 'number', isOptional: true},
        {name: 'created_by', type: 'string', isOptional: true},
        {name: 'last_modified_by', type: 'string', isOptional: true},
        {name: 'deleted_state', type: 'string', isOptional: true, isIndexed: true},
        {name: 'deleted', type: 'string', isOptional: true}, // json Deleted
        {name: 'hidden', type: 'boolean', isOptional: true},
        {name: 'me_following', type: 'boolean', isOptional: true},
        {name: 'tags', type: 'string', isOptional: true}, // json string[]
        {name: 'share_types', type: 'string', isOptional: true}, // json string[]
        {name: 'permissions_actions', type: 'string', isOptional: true}, // json string[]
        {name: 'remote_item', type: 'string', isOptional: true}, // json RemoteItem
        {name: 'file', type: 'string', isOptional: true}, // json OpenGraphFile
        {name: 'folder', type: 'string', isOptional: true}, // json Folder
        {name: 'image', type: 'string', isOptional: true}, // json Image
        {name: 'photo', type: 'string', isOptional: true}, // json Photo
        {name: 'audio', type: 'string', isOptional: true}, // json Audio
        {name: 'video', type: 'string', isOptional: true}, // json Video
        {name: 'location', type: 'string', isOptional: true}, // json GeoCoordinates
        {name: 'root', type: 'string', isOptional: true}, // json object
        {name: 'special_folder', type: 'string', isOptional: true}, // json SpecialFolder
        {name: 'lock_info', type: 'string', isOptional: true}, // json LockInfo
        {name: 'motion_photo', type: 'string', isOptional: true}, // json @libre.graph.motionPhoto
        {name: 'live_photo', type: 'string', isOptional: true}, // json @libre.graph.livePhoto
        {name: 'client_synchronize', type: 'boolean', isOptional: true}, // @client.synchronize
        {name: 'pending_operations', type: 'string', isOptional: true}, // json PendingOperations
        {name: 'file_system_info', type: 'string', isOptional: true}, // json FileSystemInfo
        {name: 'trash', type: 'string', isOptional: true}, // json Trash
        {name: 'thumbnails', type: 'string', isOptional: true}, // json ThumbnailSet[]
        {name: 'permissions', type: 'string', isOptional: true}, // json Permission[]
        {name: 'children', type: 'string', isOptional: true}, // json DriveItem[]
        {name: 'is_favorite', type: 'boolean', isOptional: true, isIndexed: true},
        {name: 'raw_json', type: 'string'},
        {name: 'last_fetched_at', type: 'number'},
    ],
});
