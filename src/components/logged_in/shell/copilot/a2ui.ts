export type A2uiMessage = Record<string, unknown>;

export const BASIC_CATALOG_ID = 'https://a2ui.org/specification/v0_9/catalogs/basic/catalog.json';

export const isMessageList = (value: unknown): value is A2uiMessage[] =>
    Array.isArray(value) && value.every((m) => !!m && typeof m === 'object');

export const componentsMissingKey = (messages: A2uiMessage[]): string[] =>
    messages.flatMap((message) => {
        const update = message.updateComponents as {components?: unknown} | undefined;
        if (!update || !Array.isArray(update.components)) {
            return [];
        }
        return (update.components as Record<string, unknown>[])
            .filter((c) => typeof c?.component !== 'string')
            .map((c) => (typeof c?.id === 'string' ? c.id : '(no id)'));
    });

export const emptyA2ui = JSON.stringify(
    [
        {
            version: 'v0.9',
            createSurface: {
                surfaceId: 'main',
                catalogId: BASIC_CATALOG_ID,
            },
        },
        {
            version: 'v0.9',
            updateComponents: {
                surfaceId: 'main',
                components: [{id: 'root', component: 'Column', children: []}],
            },
        },
    ],
    null,
    2,
);
