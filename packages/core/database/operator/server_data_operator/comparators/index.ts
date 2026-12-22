// Copyright (c) 2015-present Mattermost, Inc. All Rights Reserved.
// See LICENSE.txt for license information.

export const buildPreferenceKey = (pref: {category: string; name: string}) => {
    return `${pref.category}-${pref.name}`;
};

export const buildGroupMembershipKey = (membership: {
    group_id?: string;
    user_id?: string;
    groupId?: string;
    userId?: string;
}) => {
    if ('group_id' in membership) {
        return `${membership.group_id}-${membership.user_id}`;
    }
    return `${membership.groupId}-${membership.userId}`;
};

export const buildResourceTagKey = (rt: {resource_id?: string; tag?: string; resourceId?: string}) => {
    if ('resource_id' in rt) {
        return `${rt.resource_id}-${rt.tag}`;
    }
    return `${rt.resourceId}-${rt.tag}`;
};
