import {BehaviorSubject} from 'rxjs';

import type {TaskDropTarget} from '@/utils/tasks/tree';

export type TaskDragState = {
    listId: string;
    taskId: number;
    phase: 'dragging' | 'settling';
    target: TaskDropTarget | null;
} | null;

/** Planify's drag events as one transient observable session. Task data remains in WatermelonDB. */
class TasksDragStoreSingleton {
    private readonly subject = new BehaviorSubject<TaskDragState>(null);

    observe = () => this.subject.asObservable();
    getState = () => this.subject.value;

    begin = (listId: string, taskId: number) => {
        this.subject.next({listId, taskId, phase: 'dragging', target: null});
    };

    hover = (listId: string, target: TaskDropTarget | null) => {
        const current = this.subject.value;
        if (!current || current.listId !== listId || current.phase !== 'dragging') {
            return;
        }
        const old = current.target;
        if (old === null && target === null) return;
        if (old?.kind === 'end' && target?.kind === 'end' && old.parentId === target.parentId) return;
        if (old?.kind === 'subtask' && target?.kind === 'subtask' && old.taskId === target.taskId) return;
        if (old?.kind === 'before' && target?.kind === 'before' && old.taskId === target.taskId) return;
        this.subject.next({...current, target});
    };

    finish = (listId: string): TaskDragState => {
        const current = this.subject.value;
        if (current?.listId !== listId || current.phase !== 'dragging') return null;
        this.subject.next({...current, phase: 'settling', target: null});
        return current;
    };

    clear = (listId: string) => {
        if (this.subject.value?.listId === listId) this.subject.next(null);
    };
}

const TasksDragStore = new TasksDragStoreSingleton();
export default TasksDragStore;
