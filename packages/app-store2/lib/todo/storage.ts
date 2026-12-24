export type Item = {text: string; done: boolean};

const KEY = 'todo:items';

export function loadItems(): Item[] {
    try {
        return JSON.parse(localStorage.getItem(KEY) ?? '[]');
    } catch {
        return [];
    }
}

export function saveItems(items: Item[]) {
    localStorage.setItem(KEY, JSON.stringify(items));
}
