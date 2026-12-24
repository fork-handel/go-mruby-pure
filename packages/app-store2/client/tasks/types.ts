// Generated from Vikunja OpenAPI v2.9.1 (~/Downloads/api-1.json) — do not edit by hand.
// Source: components/schemas of the Vikunja API. Regenerate when the spec changes.

export interface User {
    bot_owner?: User;
    bot_owner_id?: number;
    created?: string;
    email?: string;
    id?: number;
    name?: string;
    updated?: string;
    username?: string;
}

export interface Label {
    created?: string;
    created_by?: User;
    description?: string;
    hex_color?: string;
    id?: number;
    title?: string;
    updated?: string;
}

export interface Project {
    background_blur_hash?: string;
    background_information?: unknown;
    created?: string;
    deleted_at?: string;
    deleted_by?: User;
    description?: string;
    hex_color?: string;
    id?: number;
    identifier?: string;
    is_archived?: boolean;
    is_favorite?: boolean;
    is_shared?: boolean;
    max_permission?: number | null;
    owner?: User;
    parent_project_id?: number | null;
    position?: number;
    subscription?: Subscription;
    title?: string;
    updated?: string;
    views?: ProjectView[] | null;
}

export interface ProjectView {
    bucket_configuration?: ProjectViewBucketConfiguration[] | null;
    bucket_configuration_mode?: 'none' | 'manual' | 'filter';
    created?: string;
    default_bucket_id?: number;
    done_bucket_id?: number;
    filter?: TaskCollection;
    id?: number;
    position?: number;
    project_id?: number;
    title?: string;
    updated?: string;
    view_kind?: 'list' | 'gantt' | 'table' | 'kanban';
}

export interface TaskCollection {
    filter?: string;
    filter_include_nulls?: boolean;
    include_subprojects?: boolean;
    order_by?: string[] | null;
    s?: string;
    sort_by?: string[] | null;
}

export interface ProjectViewBucketConfiguration {
    filter?: TaskCollection;
    title?: string;
}

export interface Subscription {
    created?: string;
    entity?: 'project' | 'task';
    entity_id?: number;
    id?: number;
}

export interface TaskReminder {
    relative_period?: number;
    relative_to?: string;
    reminder?: string;
}

export interface TaskPosition {
    position?: number;
    project_view_id?: number;
    task_id?: number;
}

export interface Bucket {
    count?: number;
    created?: string;
    created_by?: User;
    id?: number;
    limit?: number;
    position?: number;
    project_view_id?: number;
    tasks?: Task[] | null;
    title?: string;
    updated?: string;
}

export interface TaskBucket {
    bucket?: Bucket;
    bucket_id?: number;
    project_view_id?: number;
    task?: Task;
    task_id?: number;
}

export interface TaskAssginee {
    created?: string;
    user_id?: number;
}

export interface LabelTask {
    created?: string;
    label_id?: number;
}

export interface TaskRelation {
    created?: string;
    created_by?: User;
    other_task_id?: number;
    relation_kind?:
        | 'subtask'
        | 'parenttask'
        | 'related'
        | 'duplicateof'
        | 'duplicates'
        | 'blocking'
        | 'blocked'
        | 'precedes'
        | 'follows'
        | 'copiedfrom'
        | 'copiedto';
    task_id?: number;
}

export interface File {
    created?: string;
    id?: number;
    mime?: string;
    name?: string;
    size?: number;
}

export interface TaskAttachment {
    created?: string;
    created_by?: User;
    file?: File;
    id?: number;
    task_id?: number;
}

export interface TaskComment {
    author?: User;
    comment?: string;
    created?: string;
    id?: number;
    reactions?: Record<string, User[] | null>;
    updated?: string;
}

export interface Reaction {
    created?: string;
    user?: User;
    value?: string;
}

export interface Task {
    assignees?: User[] | null;
    attachments?: TaskAttachment[] | null;
    bucket_id?: number;
    buckets?: Bucket[] | null;
    comment_count?: number;
    comments?: TaskComment[] | null;
    cover_image_attachment_id?: number;
    created?: string;
    created_by?: User;
    deleted_at?: string;
    deleted_by?: User;
    description?: string;
    done?: boolean;
    done_at?: string;
    due_date?: string;
    end_date?: string;
    hex_color?: string;
    id?: number;
    identifier?: string;
    index?: number;
    is_favorite?: boolean;
    is_unread?: boolean;
    labels?: Label[] | null;
    percent_done?: number;
    position?: number;
    positions?: TaskPosition[] | null;
    priority?: number;
    project_id?: number;
    reactions?: Record<string, User[] | null>;
    related_tasks?: Record<string, Task[] | null>;
    reminders?: TaskReminder[] | null;
    repeat_after?: number;
    repeat_mode?: number;
    start_date?: string;
    subscription?: Subscription;
    time_entries_count?: number;
    title?: string;
    updated?: string;
}

// Vikunja spells the assignee schema 'TaskAssginee'.
export type TaskAssignee = TaskAssginee;
