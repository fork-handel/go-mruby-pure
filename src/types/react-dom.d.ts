/**
 * `react-dom` is a real dependency (react-native-web needs it to render on
 * web) but @types/react-dom isn't installed, so its only consumer here —
 * ResourceTable.tsx's `flushSync`, forcing the drag-ghost's content to paint
 * before `DataTransfer.setDragImage` reads it — has no types to import.
 * Declaring just that one export avoids adding @types/react-dom as a new
 * dependency for a single function.
 */
declare module 'react-dom' {
    export function flushSync<T>(fn: () => T): T;
}
