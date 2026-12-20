import type {A2uiMessage} from '@/components/logged_in/shell/copilot/a2ui';
import GtkBox from '@/components/adw/GtkBox';
import GtkLabel from '@/components/adw/GtkLabel';
import GtkButton from '@/components/adw/GtkButton';

type ComponentRecord = Record<string, unknown> & {id: string; component: string};

function tokenId(token: unknown): string | undefined {
    if (typeof token === 'string') return token;
    if (token && typeof token === 'object' && typeof (token as {id?: unknown}).id === 'string') {
        return (token as {id: string}).id;
    }
    return undefined;
}

function buildIndex(messages: A2uiMessage[]): {index: Map<string, ComponentRecord>; rootId?: string} {
    const index = new Map<string, ComponentRecord>();
    let rootId: string | undefined;

    for (const message of messages) {
        const create = message.createSurface as {root?: unknown} | undefined;
        if (create && typeof create.root === 'string') {
            rootId = create.root;
        }
        const update = message.updateComponents as {components?: unknown} | undefined;
        if (!update || !Array.isArray(update.components)) continue;
        for (const raw of update.components as Record<string, unknown>[]) {
            if (typeof raw?.id === 'string' && typeof raw?.component === 'string') {
                index.set(raw.id, raw as ComponentRecord);
                if (!rootId && raw.id === 'root') rootId = 'root';
            }
        }
    }

    return {index, rootId};
}

function Node({id, index}: {id: string; index: Map<string, ComponentRecord>}) {
    const record = index.get(id);
    if (!record) return null;

    const children = Array.isArray(record.children) ? (record.children as unknown[]) : [];
    const childIds = children.map(tokenId).filter((v): v is string => !!v);
    const singleChildId = tokenId(record.child);

    switch (record.component) {
        case 'Column':
            return (
                <GtkBox className='gap-2'>
                    {childIds.map((childId) => (
                        <Node key={childId} id={childId} index={index} />
                    ))}
                </GtkBox>
            );
        case 'Row':
            return (
                <GtkBox className='flex-row flex-wrap gap-2'>
                    {childIds.map((childId) => (
                        <Node key={childId} id={childId} index={index} />
                    ))}
                </GtkBox>
            );
        case 'List':
            return (
                <GtkBox
                    className={
                        typeof record.direction === 'string' && record.direction === 'horizontal'
                            ? 'flex-row gap-2'
                            : 'gap-2'
                    }
                >
                    {childIds.map((childId) => (
                        <Node key={childId} id={childId} index={index} />
                    ))}
                </GtkBox>
            );
        case 'Card':
            return (
                <GtkBox className='border p-3'>
                    {singleChildId ? <Node id={singleChildId} index={index} /> : null}
                </GtkBox>
            );
        case 'Text': {
            const variant = String(record.variant ?? 'body');
            const isHeading = variant.startsWith('h');
            return <GtkLabel className={isHeading ? '' : ''}>{String(record.text ?? '')}</GtkLabel>;
        }
        case 'Button':
            return (
                <GtkButton disabled className='self-start border px-3 py-1.5'>
                    {singleChildId ? (
                        <Node id={singleChildId} index={index} />
                    ) : (
                        <GtkLabel className=''>Button</GtkLabel>
                    )}
                </GtkButton>
            );
        case 'Image':
            return record.url ? (
                <GtkBox className='h-32 w-full items-center justify-center'>
                    <GtkLabel className=''>image: {String(record.url)}</GtkLabel>
                </GtkBox>
            ) : null;
        case 'Divider':
            return <GtkBox className='h-px w-full' />;
        case 'CheckBox':
            return (
                <GtkBox className='flex-row items-center gap-2'>
                    <GtkBox className={`size-4 rounded border ${record.value === true ? '' : ''}`} />
                    <GtkLabel className=''>{String(record.label ?? '')}</GtkLabel>
                </GtkBox>
            );
        case 'TextField':
            return (
                <GtkBox className='border px-2 py-1.5'>
                    <GtkLabel className=''>{String(record.label ?? '')}</GtkLabel>
                    <GtkLabel className=''>{String(record.value ?? '')}</GtkLabel>
                </GtkBox>
            );
        default:
            return <GtkLabel className=''>Unsupported component: {record.component}</GtkLabel>;
    }
}

export default function A2uiPreview({messages}: {messages: A2uiMessage[]}) {
    const {index, rootId} = buildIndex(messages);
    const root = rootId ?? 'root';

    if (!index.has(root)) {
        return <GtkLabel className='p-4'>This document describes no surface.</GtkLabel>;
    }

    return (
        <GtkBox className='p-4'>
            <Node id={root} index={index} />
        </GtkBox>
    );
}
